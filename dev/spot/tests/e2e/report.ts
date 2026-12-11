// The report of the E2E test, made from the records of its runs: the decision it serves, and, for
// each case and each of its Thens, how many of the case's runs that ran as the case means it held
// in, with the line of each run's record that shows it; each other run apart, with where it went
// otherwise. It exits with 1 where the answer is no.
//
//   bun dev/spot/tests/e2e/report.ts <records, the folder that SPOT_E2E_RECORDS named>
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { CASES, caseOf } from "./case";
import { faultsOf, runOf, type Fault } from "./checks";
import { linesOf, RECORDS, type PageLine } from "./records";

/** The decision that the report serves. */
export const DECISION =
  "Decision: whether what the user meets on spot's page holds on its real server and page, with each comment's worker writing in its thread, as Waiting, Doing, and Done show, in the golden path, a question with no file open, the review of a pull request's diff in PR mode, and the width that the user drags the lane of threads to, so that spot can be released.";

/** How a Then of a case held: in how many of the case's counted runs, and where in each. */
type Value = { step: string; passed: number; places: string[] };

/**
 * What the report counted: whether the answer is yes, the runs counted, each other, and, for each
 * case by its slug, its runs, counted or not, and its values.
 */
export type Report = {
  holds: boolean;
  counted: string[];
  leftOut: { run: string; faults: Fault[] }[];
  cases: { slug: string; runs: number; counted: number; values: Value[] }[];
};

function runsIn(records: string): string[] {
  return readdirSync(records, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(records, entry.name, RECORDS.run)))
    .map((entry) => entry.name)
    .sort();
}

function placeOf(run: string, lines: PageLine[], step: string): { passed: boolean; place: string } {
  const index = lines.findIndex((line) => line.name === step);
  const line = lines[index];
  if (line === undefined) return { passed: false, place: `${run}/${RECORDS.page} not reached` };
  const place = `${run}/${RECORDS.page}:${index + 1}`;
  return line.passed
    ? { passed: true, place: `${place} passed` }
    : { passed: false, place: `${place} failed: ${(line.error ?? "").replace(/\s+/g, " ")}` };
}

/** Counts the report from the runs whose records lie in `records`. */
export function reportOf(records: string): Report {
  const counted: string[] = [];
  const leftOut: Report["leftOut"] = [];
  const slugOf = new Map<string, string>();
  for (const run of runsIn(records)) {
    const folder = join(records, run);
    slugOf.set(run, caseOf(runOf(folder).case).slug);
    const faults = faultsOf(folder);
    if (faults.length === 0) counted.push(run);
    else leftOut.push({ run, faults: faults.map((f) => ({ ...f, place: `${run}/${f.place}` })) });
  }
  const cases = CASES.map((played) => {
    const pages = counted
      .filter((run) => slugOf.get(run) === played.slug)
      .map((run) => ({ run, lines: linesOf<PageLine>(join(records, run), RECORDS.page) }));
    const values = played.steps
      .filter((step) => step.kind === "then")
      .map(({ name }) => {
        const found = pages.map(({ run, lines }) => placeOf(run, lines, name));
        return {
          step: name,
          passed: found.filter((each) => each.passed).length,
          places: found.map((each) => each.place),
        };
      });
    const runs = [...slugOf.values()].filter((slug) => slug === played.slug).length;
    return { slug: played.slug, runs, counted: pages.length, values };
  });
  const holds =
    leftOut.length === 0 &&
    cases.every(
      ({ counted: runs, values }) => runs > 0 && values.every(({ passed }) => passed === runs),
    );
  return { holds, counted, leftOut, cases };
}

/** Gives the report as the developer reads it. */
export function textOf(report: Report): string {
  const runs = report.counted.length + report.leftOut.length;
  const answer = report.holds
    ? `Answer: yes. Each Then held in ${runs === 1 ? "the one run" : `all ${runs} runs`}, which ran as their case means.`
    : "Answer: no. A Then didn't hold, a run went otherwise than its case means, or a case ran in no run.";
  const lines = [DECISION, answer, "", `Runs counted: ${report.counted.length} of ${runs}`];
  for (const { slug, runs: all, counted, values } of report.cases) {
    lines.push("", `${slug}: ${counted} of ${all} runs counted`);
    for (const { step, passed, places } of values) {
      lines.push(`${step}: ${passed} of ${counted}`, ...places.map((p) => `  ${p}`));
    }
  }
  if (report.leftOut.length > 0) {
    lines.push("", "Runs left out, as they went otherwise than their case means:");
    for (const { run, faults } of report.leftOut) {
      lines.push(`  ${run}:`, ...faults.map((f) => `    ${f.place}: ${f.check}: ${f.said}`));
    }
  }
  return `${lines.join("\n")}\n`;
}

if (import.meta.main) {
  const [records] = Bun.argv.slice(2);
  if (records === undefined) {
    console.error("Usage: bun dev/spot/tests/e2e/report.ts <records>");
    process.exit(2);
  }
  const report = reportOf(records);
  process.stdout.write(textOf(report));
  process.exit(report.holds ? 0 : 1);
}
