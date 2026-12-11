// The report of the E2E test, counted from runs' records: copies of each case's pilot run's, as it
// ran, and changed where a case's Given names a run that went otherwise.
import { expect, test } from "bun:test";
import { cpSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { GOLDEN_PATH, LANE_WIDTH, PR_DIFF, PR_RENDERED, QUESTION, type Case } from "../../e2e/case";
import { CHECKS } from "../../e2e/checks";
import { DECISION, reportOf, textOf } from "../../e2e/report";
import { newFolder } from "../folders";

const PILOTS = join(import.meta.dir, "..", "..", "e2e", "records", "pilot");

function thensOf(played: Case): string[] {
  return played.steps.filter((step) => step.kind === "then").map((step) => step.name);
}
const THENS = thensOf(GOLDEN_PATH);

function run(records: string, name: string, played: Case = GOLDEN_PATH): string {
  const folder = join(records, name);
  cpSync(join(PILOTS, played.slug), folder, { recursive: true });
  return folder;
}

function asked(records: string, name: string): void {
  run(records, name, QUESTION);
}

function reviewed(records: string, name: string): void {
  run(records, name, PR_DIFF);
}

function rendered(records: string, name: string): void {
  run(records, name, PR_RENDERED);
}

// The lane's width's pilot ran on the page whose lane outgrew the drag, so a run of it that passed
// is its copy with its last Then held, as a page that keeps the width would record it.
function dragged(records: string, name: string): string {
  const folder = run(records, name, LANE_WIDTH);
  const page = join(folder, "page.jsonl");
  const lines = readFileSync(page, "utf-8")
    .split("\n")
    .filter((line) => line !== "");
  const { error: _error, ...last } = JSON.parse(lines.at(-1) ?? "");
  lines[lines.length - 1] = JSON.stringify({ ...last, passed: true, saw: { width: 504 } });
  writeFileSync(page, `${lines.join("\n")}\n`);
  const runPath = join(folder, "run.json");
  const ran = JSON.parse(readFileSync(runPath, "utf-8"));
  writeFileSync(runPath, JSON.stringify({ ...ran, end: { status: "passed" } }));
  return folder;
}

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

test("Given three runs of each case that ran as meant and passed, when the report counts them, then each Then of each case holds in 3 of 3, each at its line", () => {
  const records = newFolder();
  for (const name of ["a", "b", "c"]) run(records, name);
  for (const name of ["q-a", "q-b", "q-c"]) asked(records, name);
  for (const name of ["r-a", "r-b", "r-c"]) reviewed(records, name);
  for (const name of ["s-a", "s-b", "s-c"]) rendered(records, name);
  for (const name of ["w-a", "w-b", "w-c"]) dragged(records, name);
  const report = reportOf(records);
  expect(report.holds).toBe(true);
  expect(report.counted).toEqual([
    "a",
    "b",
    "c",
    "q-a",
    "q-b",
    "q-c",
    "r-a",
    "r-b",
    "r-c",
    "s-a",
    "s-b",
    "s-c",
    "w-a",
    "w-b",
    "w-c",
  ]);
  expect(report.leftOut).toEqual([]);
  expect(
    report.cases.map(({ slug, values }) => ({
      slug,
      values: values.map(({ step, passed }) => ({ step, passed })),
    })),
  ).toEqual(
    [GOLDEN_PATH, QUESTION, PR_DIFF, PR_RENDERED, LANE_WIDTH].map((played) => ({
      slug: played.slug,
      values: thensOf(played).map((step) => ({ step, passed: 3 })),
    })),
  );
  expect(report.cases[0]?.values[0]?.places).toEqual([
    "a/page.jsonl:7 passed",
    "b/page.jsonl:7 passed",
    "c/page.jsonl:7 passed",
  ]);
  expect(report.cases[1]?.values[0]?.places).toEqual([
    "q-a/page.jsonl:4 passed",
    "q-b/page.jsonl:4 passed",
    "q-c/page.jsonl:4 passed",
  ]);
  expect(report.cases[2]?.values[0]?.places).toEqual([
    "r-a/page.jsonl:7 passed",
    "r-b/page.jsonl:7 passed",
    "r-c/page.jsonl:7 passed",
  ]);
  expect(report.cases[3]?.values[0]?.places).toEqual([
    "s-a/page.jsonl:6 passed",
    "s-b/page.jsonl:6 passed",
    "s-c/page.jsonl:6 passed",
  ]);
  expect(report.cases[4]?.values[1]?.places).toEqual([
    "w-a/page.jsonl:8 passed",
    "w-b/page.jsonl:8 passed",
    "w-c/page.jsonl:8 passed",
  ]);
});

test("Given runs of the golden path alone, when the report counts them, then it doesn't hold, as the other cases ran in none", () => {
  const records = newFolder();
  run(records, "a");
  const report = reportOf(records);
  expect(report.holds).toBe(false);
  expect(report.cases.map(({ slug, runs }) => ({ slug, runs }))).toEqual([
    { slug: GOLDEN_PATH.slug, runs: 1 },
    { slug: QUESTION.slug, runs: 0 },
    { slug: PR_DIFF.slug, runs: 0 },
    { slug: PR_RENDERED.slug, runs: 0 },
    { slug: LANE_WIDTH.slug, runs: 0 },
  ]);
});

test("Given a run that stopped before its end beside one that passed, when the report counts them, then it counts the one and lists the other apart with where", () => {
  const records = newFolder();
  run(records, "a");
  asked(records, "q");
  reviewed(records, "r");
  rendered(records, "s");
  dragged(records, "w");
  const stopped = run(records, "b");
  const { end: _end, ...ran } = JSON.parse(readFileSync(join(stopped, "run.json"), "utf-8"));
  writeFileSync(join(stopped, "run.json"), JSON.stringify(ran));
  const report = reportOf(records);
  expect(report.holds).toBe(false);
  expect(report.counted).toEqual(["a", "q", "r", "s", "w"]);
  expect(report.leftOut).toEqual([
    { run: "b", faults: [{ check: CHECKS.ended, place: "b/run.json:end", said: "ended as none" }] },
  ]);
  expect(report.cases.every(({ values }) => values.every(({ passed }) => passed === 1))).toBe(true);
});

test("Given a run whose answer didn't show, when the report counts it, then that Then holds in 0 of 1 at its line, and the Thens after it are not reached", () => {
  const records = newFolder();
  failAt(run(records, "a"), 8);
  asked(records, "q");
  const report = reportOf(records);
  expect(report.holds).toBe(false);
  expect(report.counted).toEqual(["a", "q"]);
  const values = report.cases[0]?.values ?? [];
  expect(values[0]).toEqual({
    step: THENS[0] ?? "",
    passed: 1,
    places: ["a/page.jsonl:7 passed"],
  });
  expect(values[1]).toEqual({
    step: THENS[1] ?? "",
    passed: 0,
    places: ["a/page.jsonl:8 failed: not shown"],
  });
  expect(values[2]?.places).toEqual(["a/page.jsonl not reached"]);
});

test("Given no run, when the report counts the records, then it doesn't hold", () => {
  const report = reportOf(newFolder());
  expect(report.holds).toBe(false);
  expect(report.counted).toEqual([]);
});

test("Given a run of each case that passed, when the report is written, then it states the decision, the answer, and each case's values with their places", () => {
  const records = newFolder();
  run(records, "a");
  asked(records, "q");
  reviewed(records, "r");
  rendered(records, "s");
  dragged(records, "w");
  const text = textOf(reportOf(records));
  expect(text).toStartWith(`${DECISION}\nAnswer: yes`);
  for (const played of [GOLDEN_PATH, QUESTION, PR_DIFF, PR_RENDERED, LANE_WIDTH]) {
    const at = text.indexOf(`${played.slug}: 1 of 1 runs counted`);
    expect(at).toBeGreaterThan(-1);
    for (const step of thensOf(played))
      expect(text.indexOf(`${step}: 1 of 1`, at)).toBeGreaterThan(at);
  }
  expect(text).toContain("  a/page.jsonl:14 passed");
  expect(text).toContain("  q/page.jsonl:8 passed");
  expect(text).toContain("  r/page.jsonl:13 passed");
  expect(text).toContain("  s/page.jsonl:12 passed");
  expect(text).toContain("  w/page.jsonl:8 passed");
});

test("Given the lane's width's pilot, whose lane outgrew the drag, when the report counts it, then it counts the run, and the Then after the drag holds in 0 of 1 at its line", () => {
  const records = newFolder();
  run(records, "w", LANE_WIDTH);
  const report = reportOf(records);
  expect(report.holds).toBe(false);
  expect(report.counted).toEqual(["w"]);
  const [during, after] = report.cases[4]?.values ?? [];
  expect(during).toEqual({
    step: thensOf(LANE_WIDTH)[0] ?? "",
    passed: 1,
    places: ["w/page.jsonl:6 passed"],
  });
  expect(after?.passed).toBe(0);
  expect(after?.places[0]).toStartWith("w/page.jsonl:8 failed: ");
});
