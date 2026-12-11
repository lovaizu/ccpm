// The checks of a run of the E2E test, on the records of each case's pilot run, which ran as the
// case means, and on copies of them broken in each way that a check must catch.
import { expect, test } from "bun:test";
import { cpSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CHECKS, faultsOf } from "../../e2e/checks";
import { newFolder } from "../folders";

const PILOTS = join(import.meta.dir, "..", "..", "e2e", "records", "pilot");
const PILOT = join(PILOTS, "golden-path");
const QUESTION_PILOT = join(PILOTS, "question");
const PR_DIFF_PILOT = join(PILOTS, "pr-diff");
const PR_RENDERED_PILOT = join(PILOTS, "pr-diff-rendered");
const LANE_WIDTH_PILOT = join(PILOTS, "lane-width");

function broken(file: string, change: (records: any) => any): string {
  const folder = newFolder();
  cpSync(PILOT, folder, { recursive: true });
  const path = join(folder, file);
  const text = readFileSync(path, "utf-8");
  if (file.endsWith(".jsonl")) {
    const lines = text
      .split("\n")
      .filter((line) => line !== "")
      .map((line) => JSON.parse(line));
    const changed: unknown[] = change(lines);
    writeFileSync(path, changed.map((line) => `${JSON.stringify(line)}\n`).join(""));
  } else {
    writeFileSync(path, JSON.stringify(change(JSON.parse(text))));
  }
  return folder;
}

function found(folder: string): { check: string; place: string }[] {
  return faultsOf(folder).map(({ check, place }) => ({ check, place }));
}

function at(lines: any[], is: (line: any) => boolean): number {
  return lines.findIndex(is);
}

test("Given the golden path's pilot's records, when the checks read them, then they find no fault", () => {
  expect(faultsOf(PILOT)).toEqual([]);
});

test("Given the question's pilot's records, when the checks read them, then they find no fault", () => {
  expect(faultsOf(QUESTION_PILOT)).toEqual([]);
});

test("Given the pull request's diff's pilot's records, when the checks read them, then they find no fault", () => {
  expect(faultsOf(PR_DIFF_PILOT)).toEqual([]);
});

test("Given the rendered diff's pilot's records, when the checks read them, then they find no fault", () => {
  expect(faultsOf(PR_RENDERED_PILOT)).toEqual([]);
});

test("Given the lane's width's pilot's records, which failed at its last Then, when the checks read them, then they find no fault", () => {
  expect(faultsOf(LANE_WIDTH_PILOT)).toEqual([]);
});

test("Given a run of the question whose page took the golden path's steps, when the checks read it, then the order fails at the first step of the golden path's own", () => {
  const folder = broken("run.json", (run) => ({
    ...run,
    case: JSON.parse(readFileSync(join(QUESTION_PILOT, "run.json"), "utf-8")).case,
  }));
  expect(found(folder)).toContainEqual({ check: CHECKS.order, place: "page.jsonl:2" });
});

test("Given a run that started in a project with changes, when the checks read it, then the clean start fails at run.json", () => {
  const folder = broken("run.json", (run) => ({ ...run, start: { ...run.start, isClean: false } }));
  expect(found(folder)).toEqual([{ check: CHECKS.clean, place: "run.json:start" }]);
});

test("Given a run that started with spot's work of another run kept, when the checks read it, then the clean start fails at run.json", () => {
  const folder = broken("run.json", (run) => ({
    ...run,
    start: { ...run.start, isWorkKept: true },
  }));
  expect(found(folder)).toEqual([{ check: CHECKS.clean, place: "run.json:start" }]);
});

test("Given a run stopped before its end, when the checks read it, then the end fails at run.json", () => {
  const folder = broken("run.json", ({ end: _end, ...run }) => run);
  expect(found(folder)).toEqual([{ check: CHECKS.ended, place: "run.json:end" }]);
});

test("Given a run that Playwright interrupted, when the checks read it, then the end fails at run.json", () => {
  const folder = broken("run.json", (run) => ({ ...run, end: { status: "interrupted" } }));
  expect(found(folder)).toEqual([{ check: CHECKS.ended, place: "run.json:end" }]);
});

test("Given two steps of the user's in another order, when the checks read the run, then the order fails at the first out of place", () => {
  const folder = broken("page.jsonl", (lines) => [lines[0], lines[2], lines[1], ...lines.slice(3)]);
  expect(found(folder)).toEqual([{ check: CHECKS.order, place: "page.jsonl:2" }]);
});

test("Given a step after one that failed, when the checks read the run, then the order fails at the step after it", () => {
  const folder = broken("page.jsonl", (lines) => [
    ...lines.slice(0, 6),
    { ...lines[6], passed: false, error: "no prompt" },
    ...lines.slice(7),
  ]);
  expect(found(folder)).toEqual([{ check: CHECKS.order, place: "page.jsonl:8" }]);
});

test("Given a run that passed with a step missing at the end, when the checks read it, then the order fails after the last line", () => {
  const folder = broken("page.jsonl", (lines) => lines.slice(0, -1));
  expect(found(folder)).toEqual([{ check: CHECKS.order, place: "page.jsonl:14" }]);
});

test("Given a run that failed at a step and took none after it, when the checks read it, then they find no fault", () => {
  const folder = broken("page.jsonl", (lines) => [
    ...lines.slice(0, 6),
    { ...lines[6], passed: false, error: "no prompt" },
  ]);
  const ended = broken("run.json", (run) => ({ ...run, end: { status: "failed" } }));
  cpSync(join(ended, "run.json"), join(folder, "run.json"));
  expect(found(folder)).toEqual([]);
});

test("Given a post that the server refused, when the checks read the run, then the replay fails at that post", () => {
  let index = -1;
  const folder = broken("mod.jsonl", (lines) => {
    index = at(lines, (line) => line.kind === "posted" && line.path === "/handoffs");
    lines[index] = { ...lines[index], status: 400 };
    return lines;
  });
  expect(found(folder)).toEqual([{ check: CHECKS.replay, place: `mod.jsonl:${index + 1}` }]);
});

test("Given the answer posted before the prompt was taken, when the checks read the run, then the replay fails at the answer", () => {
  let index = -1;
  const folder = broken("mod.jsonl", (lines) => {
    const results = at(lines, (line) => line.path === "/results" && line.body.result.submitted);
    const answer = at(lines, (line) => line.path === "/answers");
    [lines[results], lines[answer]] = [lines[answer], lines[results]];
    index = results;
    return lines;
  });
  expect(found(folder)).toEqual([{ check: CHECKS.replay, place: `mod.jsonl:${index + 1}` }]);
});

test("Given the answer posted right after the handoff, with no turn for the report, when the checks read the run, then the replay fails where that turn was meant to start", () => {
  let index = -1;
  const folder = broken("mod.jsonl", (lines) => {
    const handoff = at(lines, (line) => line.path === "/handoffs");
    index = handoff + at(lines.slice(handoff), (line) => line.body?.isBusy === true);
    return [...lines.slice(0, index), ...lines.slice(index + 2)];
  });
  expect(found(folder)).toEqual([{ check: CHECKS.replay, place: `mod.jsonl:${index + 1}` }]);
});

test("Given a recorded reply posted to a prompt that the record doesn't hold, when the checks read the run, then the replay fails at that prompt", () => {
  let index = -1;
  const folder = broken("mod.jsonl", (lines) => {
    index = at(lines, (line) => line.kind === "prompt");
    lines[index] = { ...lines[index], reply: null };
    return lines;
  });
  expect(found(folder)).toEqual([{ check: CHECKS.replay, place: `mod.jsonl:${index + 1}` }]);
});

test("Given a file written that the reply didn't change, when the checks read the run, then the replay fails at the write", () => {
  let index = -1;
  const folder = broken("mod.jsonl", (lines) => {
    index = at(lines, (line) => line.kind === "wrote");
    lines[index] = { ...lines[index], path: "src/tidy/cli.py" };
    return lines;
  });
  expect(found(folder)).toEqual([{ check: CHECKS.replay, place: `mod.jsonl:${index + 1}` }]);
});

test("Given a prompt that the record holds no reply to, which got only the prompt taken, when the checks read the run, then they find no fault", () => {
  const folder = broken("mod.jsonl", (lines) => {
    const prompt = at(lines, (line) => line.kind === "prompt" && line.reply === "reply");
    const after = lines.slice(prompt + 1);
    const next = after.findIndex((line: any) => line.kind === "took");
    return [
      ...lines.slice(0, prompt),
      { ...lines[prompt], text: lines[prompt].text.replace("lines 5-9", "lines 5-8"), reply: null },
      after[2],
      ...after.slice(next),
    ];
  });
  expect(found(folder)).toEqual([]);
});
