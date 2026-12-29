import { expect, test } from "bun:test";
import { cpSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as v from "valibot";
import { CHECKS, faultsOf, runOf } from "../../e2e/checks";
import type { RunRecord } from "../../e2e/records";
import { newFolder } from "../folders";

const PILOTS = join(import.meta.dir, "..", "..", "e2e", "records", "pilot");
const PILOT = join(PILOTS, "golden-path");
const QUESTION_PILOT = join(PILOTS, "question");
const PR_DIFF_PILOT = join(PILOTS, "pr-diff");
const PR_RENDERED_PILOT = join(PILOTS, "pr-diff-rendered");
const LANE_WIDTH_PILOT = join(PILOTS, "lane-width");
const HTML_FILE_PILOT = join(PILOTS, "html-file");
const PR_HTML_PILOT = join(PILOTS, "pr-diff-html");
const TRANSLATION_PILOT = join(PILOTS, "translation");
const CARDS_PILOT = join(PILOTS, "cards");

const Line = v.record(v.string(), v.unknown());
type Line = v.InferOutput<typeof Line>;

function pilotCopy(pilot = PILOT): string {
  const folder = newFolder();
  cpSync(pilot, folder, { recursive: true });
  return folder;
}

function broken(file: string, change: (lines: Line[]) => unknown[], pilot = PILOT): string {
  const folder = pilotCopy(pilot);
  const path = join(folder, file);
  const lines = readFileSync(path, "utf-8")
    .split("\n")
    .filter((line) => line !== "")
    .map((line) => v.parse(Line, JSON.parse(line)));
  writeFileSync(
    path,
    change(lines)
      .map((line) => `${JSON.stringify(line)}\n`)
      .join(""),
  );
  return folder;
}

function brokenRun(change: (run: RunRecord) => unknown): string {
  const folder = pilotCopy();
  writeFileSync(join(folder, "run.json"), JSON.stringify(change(runOf(folder))));
  return folder;
}

function found(folder: string): { check: string; place: string }[] {
  return faultsOf(folder).map(({ check, place }) => ({ check, place }));
}

function at(lines: Line[], is: (line: Line) => boolean): number {
  return lines.findIndex(is);
}

function failed(folder: string): string {
  const run = runOf(folder);
  writeFileSync(join(folder, "run.json"), JSON.stringify({ ...run, end: { status: "failed" } }));
  return folder;
}

function lastHandoverLeftOut(lines: Line[]): Line[] {
  const handed = lines.findLastIndex((line) => line.kind === "handed over");
  return lines.filter((_, each) => each !== handed);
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
  const folder = brokenRun((run) => ({
    ...run,
    case: runOf(QUESTION_PILOT).case,
  }));
  expect(found(folder)).toContainEqual({ check: CHECKS.order, place: "page.jsonl:2" });
});

test("Given a run that started in a project with changes, when the checks read it, then the clean start fails at run.json", () => {
  const folder = brokenRun((run) => ({ ...run, start: { ...run.start, isClean: false } }));
  expect(found(folder)).toEqual([{ check: CHECKS.clean, place: "run.json:start" }]);
});

test("Given a run that started with spot's work of another run kept, when the checks read it, then the clean start fails at run.json", () => {
  const folder = brokenRun((run) => ({
    ...run,
    start: { ...run.start, isWorkKept: true },
  }));
  expect(found(folder)).toEqual([{ check: CHECKS.clean, place: "run.json:start" }]);
});

test("Given a run stopped before its end, when the checks read it, then the end fails at run.json", () => {
  const folder = brokenRun(({ end: _end, ...run }) => run);
  expect(found(folder)).toEqual([{ check: CHECKS.ended, place: "run.json:end" }]);
});

test("Given a run that Playwright interrupted, when the checks read it, then the end fails at run.json", () => {
  const folder = brokenRun((run) => ({ ...run, end: { status: "interrupted" } }));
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
  expect(found(folder)).toEqual([{ check: CHECKS.order, place: "page.jsonl:17" }]);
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
    const swapped: unknown[] = [...lines];
    [swapped[first], swapped[second]] = [lines[second], lines[first]];
    index = first;
    return swapped;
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
    lines[index] = { ...lines[index], asked: `${String(lines[index]?.asked)} Or not?` };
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
    const took = v.parse(
      v.object({ at: v.number(), id: v.string(), asked: v.string() }),
      lines[started],
    );
    const { id } = took;
    const asked = took.asked.replace("lines 5-9", "lines 5-8");
    const isOfWork = (line: Line) =>
      v.is(v.object({ body: v.object({ id: v.literal(id) }) }), line);
    const others = lines.filter(
      (line, each) => each > started && !isOfWork(line) && line.id !== id && line.kind !== "sent",
    );
    return [
      ...lines.slice(0, started),
      { ...lines[started], asked, agent: `unrecorded ${id}`, work: null },
      { at: took.at, kind: "posted", path: "/states", body: { id, state: "doing" }, status: 204 },
      ...others.filter((line) => line.kind === "took" || line.path === "/results"),
    ];
  });
  expect(found(folder)).toEqual([]);
});

test("Given the HTML file's pilot's records, when the checks read them, then they find no fault", () => {
  expect(faultsOf(HTML_FILE_PILOT)).toEqual([]);
});

test("Given the HTML file's diff's pilot's records, when the checks read them, then they find no fault", () => {
  expect(faultsOf(PR_HTML_PILOT)).toEqual([]);
});

test("Given the JSON file's pilot's records, when the checks read them, then they find no fault", () => {
  expect(faultsOf(join(PILOTS, "json-file"))).toEqual([]);
});

test("Given the translation's pilot's records, when the checks read them, then they find no fault", () => {
  expect(faultsOf(TRANSLATION_PILOT)).toEqual([]);
});

test("Given the cards' pilot's records, when the checks read them, then they find no fault", () => {
  expect(faultsOf(CARDS_PILOT)).toEqual([]);
});

test("Given the return's pilot's records, when the checks read them, then they find no fault", () => {
  expect(faultsOf(join(PILOTS, "return"))).toEqual([]);
});

test("Given the layout's pilot's records, when the checks read them, then they find no fault", () => {
  expect(faultsOf(join(PILOTS, "layout"))).toEqual([]);
});

test("Given the draft's pilot's records, when the checks read them, then they find no fault", () => {
  expect(faultsOf(join(PILOTS, "draft"))).toEqual([]);
});

test("Given the pilot's records of the case where the file stays, when the checks read them, then they find no fault", () => {
  expect(faultsOf(join(PILOTS, "stays"))).toEqual([]);
});

test("Given a permission request that the server refused, when the checks read the run, then the replay fails at that post", () => {
  let index = -1;
  const folder = broken(
    "mod.jsonl",
    (lines) => {
      index = at(lines, (line) => line.path === "/permissions");
      lines[index] = { ...lines[index], status: 204 };
      return lines;
    },
    CARDS_PILOT,
  );
  expect(found(folder)).toEqual([{ check: CHECKS.replay, place: `mod.jsonl:${index + 1}` }]);
});

test("Given a work that ended as stopped with no stop taken for it, when the checks read the run, then the replay fails at the ending", () => {
  let index = -1;
  const folder = broken(
    "mod.jsonl",
    (lines) => {
      const left = lines.filter((line) => line.command !== "stop");
      index = at(left, (line) => line.path === "/endings");
      return left;
    },
    HTML_FILE_PILOT,
  );
  expect(found(folder)).toEqual([{ check: CHECKS.replay, place: `mod.jsonl:${index + 1}` }]);
});

test("Given a stop whose work the double never ended, when the checks read a run that passed, then the replay fails at the stop", () => {
  let index = -1;
  const folder = broken(
    "mod.jsonl",
    (lines) => {
      index = at(lines, (line) => line.command === "stop");
      return lines.filter((line) => line.path !== "/endings");
    },
    HTML_FILE_PILOT,
  );
  expect(found(folder)).toEqual([{ check: CHECKS.replay, place: `mod.jsonl:${index + 1}` }]);
});

test("Given a translation that lost one of its recorded parts, when the checks read a run that passed, then the replay fails at the command", () => {
  let index = -1;
  const folder = broken(
    "mod.jsonl",
    (lines) => {
      index = at(lines, (line) => line.command === "passage");
      const part = at(lines, (line) => line.path === "/parts");
      return lines.filter((_, each) => each !== part);
    },
    TRANSLATION_PILOT,
  );
  expect(found(folder)).toEqual([{ check: CHECKS.replay, place: `mod.jsonl:${index + 1}` }]);
});

test("Given a translation asked in other words than the recorded, when the checks read the run, then the replay fails at the command", () => {
  let index = -1;
  const folder = broken(
    "mod.jsonl",
    (lines) => {
      index = at(lines, (line) => line.command === "passage");
      const params = v.parse(v.record(v.string(), v.unknown()), lines[index]?.params);
      lines[index] = { ...lines[index], params: { ...params, language: "ja" } };
      return lines;
    },
    TRANSLATION_PILOT,
  );
  expect(found(folder)).toEqual([{ check: CHECKS.replay, place: `mod.jsonl:${index + 1}` }]);
});
