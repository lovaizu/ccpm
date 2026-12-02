// The report of the E2E test, counted from runs' records: copies of the pilot run's, as it ran, and
// changed where a case's Given names a run that went otherwise.
import { expect, test } from "bun:test";
import { cpSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { STEPS } from "../../e2e/case";
import { CHECKS } from "../../e2e/checks";
import { DECISION, reportOf, textOf } from "../../e2e/report";
import { newFolder } from "../folders";

const PILOT = join(import.meta.dir, "..", "..", "e2e", "records", "pilot");
const THENS = STEPS.filter((step) => step.kind === "then").map((step) => step.name);

// Puts a copy of the pilot's records in `records` as the run `name`, and gives its folder.
function run(records: string, name: string): string {
  const folder = join(records, name);
  cpSync(PILOT, folder, { recursive: true });
  return folder;
}

// Has the run in `folder` fail at its line `failed` of page.jsonl, counted from 1, and stop there.
function failAt(folder: string, failed: number): void {
  const page = join(folder, "page.jsonl");
  const lines = readFileSync(page, "utf-8").split("\n").slice(0, failed);
  const last = { ...JSON.parse(lines[failed - 1] ?? ""), passed: false, error: "not shown" };
  delete last.saw;
  lines[failed - 1] = JSON.stringify(last);
  writeFileSync(page, `${lines.join("\n")}\n`);
  const runPath = join(folder, "run.json");
  const ran = JSON.parse(readFileSync(runPath, "utf-8"));
  writeFileSync(runPath, JSON.stringify({ ...ran, end: { status: "failed" } }));
}

test("Given three runs that ran as meant and passed, when the report counts them, then each Then holds in 3 of 3, each at its line", () => {
  const records = newFolder();
  for (const name of ["a", "b", "c"]) run(records, name);
  const report = reportOf(records);
  expect(report.holds).toBe(true);
  expect(report.counted).toEqual(["a", "b", "c"]);
  expect(report.leftOut).toEqual([]);
  expect(report.values.map(({ step, passed }) => ({ step, passed }))).toEqual(
    THENS.map((step) => ({ step, passed: 3 })),
  );
  expect(report.values[0]?.places).toEqual([
    "a/page.jsonl:7 passed",
    "b/page.jsonl:7 passed",
    "c/page.jsonl:7 passed",
  ]);
});

test("Given a run that stopped before its end beside one that passed, when the report counts them, then it counts the one and lists the other apart with where", () => {
  const records = newFolder();
  run(records, "a");
  const stopped = run(records, "b");
  const { end: _end, ...ran } = JSON.parse(readFileSync(join(stopped, "run.json"), "utf-8"));
  writeFileSync(join(stopped, "run.json"), JSON.stringify(ran));
  const report = reportOf(records);
  expect(report.holds).toBe(false);
  expect(report.counted).toEqual(["a"]);
  expect(report.leftOut).toEqual([
    { run: "b", faults: [{ check: CHECKS.ended, place: "b/run.json:end", said: "ended as none" }] },
  ]);
  expect(report.values.every(({ passed }) => passed === 1)).toBe(true);
});

test("Given a run whose answer didn't show, when the report counts it, then that Then holds in 0 of 1 at its line, and the Thens after it are not reached", () => {
  const records = newFolder();
  failAt(run(records, "a"), 8);
  const report = reportOf(records);
  expect(report.holds).toBe(false);
  expect(report.counted).toEqual(["a"]);
  expect(report.values[0]).toEqual({
    step: THENS[0] ?? "",
    passed: 1,
    places: ["a/page.jsonl:7 passed"],
  });
  expect(report.values[1]).toEqual({
    step: THENS[1] ?? "",
    passed: 0,
    places: ["a/page.jsonl:8 failed: not shown"],
  });
  expect(report.values[2]?.places).toEqual(["a/page.jsonl not reached"]);
});

test("Given no run, when the report counts the records, then it doesn't hold", () => {
  const report = reportOf(newFolder());
  expect(report.holds).toBe(false);
  expect(report.counted).toEqual([]);
});

test("Given a run that passed, when the report is written, then it states the decision, the answer, and each value with its places", () => {
  const records = newFolder();
  run(records, "a");
  const text = textOf(reportOf(records));
  expect(text).toStartWith(`${DECISION}\nAnswer: yes`);
  for (const step of THENS) expect(text).toContain(`${step}: 1 of 1`);
  expect(text).toContain("  a/page.jsonl:14 passed");
});
