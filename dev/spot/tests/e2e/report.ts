import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { CASES, caseOf } from "./case";
import { faultsOf, runOf, type Fault } from "./checks";
import { linesOf, PageLine, RECORDS } from "./records";

export const DECISION =
  "Decision: whether what the user meets on spot's page holds on its real server and page, with each comment's worker writing in its thread, as Waiting, Doing, and Done show, in the golden path, a question with no file open, the review of a pull request's diff in PR mode, the marks on a changed HTML file there with a comment on a marked part and its source, the width that the user drags the lane of threads to, a comment on a part of an HTML file that the user stops, a comment on a value of a JSON file, a translation turned off and on, the cards of choices and of permission, a return after the server stopped, a comment half written that stays as another file opens and while it can't be kept, the layout of the main screens, and a long file that stays where it was from the opening of a comment form to its answer, on a line near the window's bottom and on text selected far down a table, and whose line being read stays at its place as a worker's change adds lines above it, rendered and as source, so that spot can be released.";

type Value = { step: string; passed: number; places: string[] };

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
      .map((run) => ({ run, lines: linesOf(PageLine, join(records, run), RECORDS.page) }));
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
      ({ counted, values }) => counted > 0 && values.every(({ passed }) => passed === counted),
    );
  return { holds, counted, leftOut, cases };
}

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
