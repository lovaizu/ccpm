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

function failed(folder: string): string {
  const path = join(folder, "run.json");
  const run = JSON.parse(readFileSync(path, "utf-8"));
  writeFileSync(path, JSON.stringify({ ...run, end: { status: "failed" } }));
  return folder;
}

function lastHandoverLeftOut(lines: any[]): any[] {
  const handed = lines.findLastIndex((line: any) => line.kind === "handed over");
  return lines.filter((_: unknown, each: number) => each !== handed);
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

test("Given the lane's width's pilot's records, when the checks read them, then they find no fault", () => {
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
    { ...lines[6], passed: false, error: "not shown" },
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
    { ...lines[6], passed: false, error: "not shown" },
  ]);
  expect(found(failed(folder))).toEqual([]);
});

test("Given a post that the server refused, when the checks read the run, then the replay fails at that post", () => {
  let index = -1;
  const folder = broken("mod.jsonl", (lines) => {
    index = at(lines, (line) => line.kind === "posted" && line.path === "/messages");
    lines[index] = { ...lines[index], status: 400 };
    return lines;
  });
  expect(found(folder)).toEqual([{ check: CHECKS.replay, place: `mod.jsonl:${index + 1}` }]);
});

test("Given a work's result posted before its first word, when the checks read the run, then the replay fails at the result", () => {
  let index = -1;
  const folder = broken("mod.jsonl", (lines) => {
    const first = at(lines, (line) => line.path === "/messages");
    const second = first + 1 + at(lines.slice(first + 1), (line) => line.path === "/messages");
    [lines[first], lines[second]] = [lines[second], lines[first]];
    index = first;
    return lines;
  });
  expect(found(folder)).toEqual([{ check: CHECKS.replay, place: `mod.jsonl:${index + 1}` }]);
});

test("Given the reply sent to another worker than its thread's, when the checks read the run, then the replay fails at the send", () => {
  let index = -1;
  const folder = broken("mod.jsonl", (lines) => {
    index = at(lines, (line) => line.kind === "sent");
    lines[index] = { ...lines[index], agent: "a0000000000000000" };
    return lines;
  });
  expect(found(folder)).toEqual([{ check: CHECKS.replay, place: `mod.jsonl:${index + 1}` }]);
});

test("Given a comment that got the work recorded for other words, when the checks read the run, then the replay fails at its start", () => {
  let index = -1;
  const folder = broken("mod.jsonl", (lines) => {
    index = at(lines, (line) => line.kind === "started");
    lines[index] = { ...lines[index], asked: `${lines[index].asked} Or not?` };
    return lines;
  });
  expect(found(folder)).toEqual([{ check: CHECKS.replay, place: `mod.jsonl:${index + 1}` }]);
});

test("Given a comment whose recorded work the double held back, when the checks read the run, then the replay fails at its start", () => {
  let index = -1;
  const folder = broken("mod.jsonl", (lines) => {
    index = at(lines, (line) => line.kind === "started");
    lines[index] = { ...lines[index], work: null };
    return lines;
  });
  expect(found(folder)).toEqual([{ check: CHECKS.replay, place: `mod.jsonl:${index + 1}` }]);
});

test("Given a file written that the work didn't change, when the checks read the run, then the replay fails at the write", () => {
  let index = -1;
  const folder = broken("mod.jsonl", (lines) => {
    index = at(lines, (line) => line.kind === "wrote");
    lines[index] = { ...lines[index], path: "src/tidy/cli.py" };
    return lines;
  });
  expect(found(folder)).toEqual([{ check: CHECKS.replay, place: `mod.jsonl:${index + 1}` }]);
});

test("Given a run that passed with a work's replay cut short, when the checks read it, then the replay fails at the last step replayed", () => {
  const folder = broken("mod.jsonl", lastHandoverLeftOut);
  const lines = readFileSync(join(PILOT, "mod.jsonl"), "utf-8").split("\n");
  const index = lines.findLastIndex((line) => line.includes('"kind":"handed over"')) - 1;
  expect(found(folder)).toEqual([{ check: CHECKS.replay, place: `mod.jsonl:${index + 1}` }]);
});

test("Given a run that failed with a work's replay cut short, when the checks read it, then they find no fault", () => {
  expect(found(failed(broken("mod.jsonl", lastHandoverLeftOut)))).toEqual([]);
});

test("Given a comment on other lines, which no recorded worker took, started and left doing, when the checks read the run, then they find no fault", () => {
  const folder = broken("mod.jsonl", (lines) => {
    const started = at(lines, (line) => line.kind === "started");
    const { id } = lines[started];
    const asked = lines[started].asked.replace("lines 5-9", "lines 5-8");
    const others = lines.filter(
      (line: any, each: number) =>
        each > started && line.body?.id !== id && line.id !== id && line.kind !== "sent",
    );
    return [
      ...lines.slice(0, started),
      { ...lines[started], asked, agent: `unrecorded ${id}`, work: null },
      { kind: "posted", path: "/states", body: { id, state: "doing" }, status: 204 },
      ...others.filter((line: any) => line.kind === "took" || line.path === "/results"),
    ];
  });
  expect(found(folder)).toEqual([]);
});
