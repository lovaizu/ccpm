// The checks that a run of the E2E test ran as its case means, read from its records alone: it
// started clean, ended by its own result, took its case's steps in order, and its double of the mod
// replayed each work recorded for its case on the comment or reply it was recorded for. report.ts
// counts only the runs that pass them.
import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { join } from "node:path";
import { caseOf, type Case } from "./case";
import { linesOf, RECORDS, type ModLine, type PageLine, type RunRecord } from "./records";
import { recordingOf, workOf, type Recording } from "./recorded";

/** Each check, by what a run that runs as meant does. */
export const CHECKS = {
  clean: "the run started from a fresh demo project, with no change and no work of spot's kept",
  ended: "the run ended by its own result, passed, failed, or timed out",
  order: "the user took the case's steps in order, and none after a Then that failed",
  replay:
    "the double gave each comment and reply the work recorded for it alone, each reply to the worker of its thread, replayed it in its recorded order to its end or the run's, and the server took each post",
} as const;

/** Where a run went otherwise than the case means: the check, the place in its records, and how. */
export type Fault = { check: string; place: string; said: string };

function cleanFault(run: RunRecord): Fault | undefined {
  if (run.start.isClean && !run.start.isWorkKept) return undefined;
  return { check: CHECKS.clean, place: `${RECORDS.run}:start`, said: JSON.stringify(run.start) };
}

function endFault(run: RunRecord): Fault | undefined {
  const status = run.end?.status;
  if (status === "passed" || status === "failed" || status === "timedOut") return undefined;
  return { check: CHECKS.ended, place: `${RECORDS.run}:end`, said: `ended as ${status ?? "none"}` };
}

function orderFault(run: RunRecord, steps: Case["steps"], lines: PageLine[]): Fault | undefined {
  const at = (index: number, said: string): Fault => ({
    check: CHECKS.order,
    place: `${RECORDS.page}:${index + 1}`,
    said,
  });
  for (const [index, line] of lines.entries()) {
    if (index > 0 && lines[index - 1]?.passed === false) {
      return at(index, `"${line.name}" came after a step that failed`);
    }
    const meant = steps[index]?.name;
    if (line.name !== meant) return at(index, `"${line.name}" came where "${meant}" was meant`);
  }
  if (run.end?.status === "passed" && lines.length < steps.length) {
    return at(lines.length, `the run passed with "${steps[lines.length]?.name}" not taken`);
  }
  return undefined;
}

type Took = Extract<ModLine, { kind: "started" | "sent" }>;

// What the double meant to do for the work `name` under `id`, in order: each recorded step, then
// the handover.
function meantOf(recording: Recording, id: string, name: string | null): unknown[] {
  if (name === null) return [{ kind: "posted", path: "/states", body: { id, state: "doing" } }];
  const work = workOf(recording, name);
  return [
    ...work.steps.flatMap((step): unknown[] =>
      "files" in step
        ? Object.keys(step.files).map((path) => ({ kind: "wrote", id, path }))
        : [{ kind: "posted", path: step.post, body: { id, ...step.body } }],
    ),
    { kind: "handed over", id, note: work.note },
  ];
}

// The lines of what the double did for the work under `id`: each step it replayed, and its
// handover.
function doneFor(lines: ModLine[], id: string): { line: ModLine; index: number }[] {
  return lines.flatMap((line, index) => {
    const isStep =
      (line.kind === "posted" && line.path !== "/results" && line.body.id === id) ||
      ((line.kind === "wrote" || line.kind === "handed over") && line.id === id);
    return isStep ? [{ line, index }] : [];
  });
}

function shapeOf(line: ModLine): unknown {
  const { at: _at, ...shape } = line;
  if ("status" in shape) delete (shape as { status?: number }).status;
  return shape;
}

function tookFault(recording: Recording, lines: ModLine[], index: number): string | undefined {
  const took = lines[index] as Took;
  if (took.work === null) {
    const recorded = recording.works.find((work) => work.asked === took.asked);
    return recorded === undefined ? undefined : `the double held back the work ${recorded.name}`;
  }
  const work = recording.works.find((each) => each.name === took.work);
  if (work === undefined) return `the record of the case holds no work on the ${took.work}`;
  if (work.asked !== took.asked || work.agent !== took.agent) {
    return `the work ${work.name} was recorded for another worker or for other words`;
  }
  if (took.kind === "started") return undefined;
  const first = lines.find((line) => line.kind === "started" && line.thread === took.thread);
  return first?.kind === "started" && first.agent === took.agent
    ? undefined
    : "the reply went to another worker than its thread's";
}

function stepsFault(
  recording: Recording,
  lines: ModLine[],
  took: Took,
  hasEnded: boolean,
): { index: number; said: string } | undefined {
  const meant = meantOf(recording, took.id, took.work);
  const done = doneFor(lines, took.id);
  for (const [step, { line, index }] of done.entries()) {
    if (!isDeepStrictEqual(shapeOf(line), meant[step])) {
      return { index, said: `${JSON.stringify(meant[step] ?? null).slice(0, 120)} was meant here` };
    }
  }
  if (!hasEnded || done.length >= meant.length) return undefined;
  const last = done.at(-1)?.index ?? lines.indexOf(took);
  return {
    index: last,
    said: `the replay stopped before ${JSON.stringify(meant[done.length]).slice(0, 120)}`,
  };
}

// A run that passed saw each work to its end; one that failed may have stopped a replay midway.
function replayFault(recording: Recording, lines: ModLine[], passed: boolean): Fault | undefined {
  const at = (index: number, said: string): Fault => ({
    check: CHECKS.replay,
    place: `${RECORDS.mod}:${index + 1}`,
    said,
  });
  for (const [index, line] of lines.entries()) {
    if (line.kind === "posted" && line.status !== 204) {
      return at(index, `the server answered ${line.path} with ${line.status}`);
    }
    if (line.kind !== "started" && line.kind !== "sent") continue;
    const wrong = tookFault(recording, lines, index);
    if (wrong !== undefined) return at(index, wrong);
    const fault = stepsFault(recording, lines, line, passed);
    if (fault !== undefined) return at(fault.index, fault.said);
  }
  return undefined;
}

/** Gives the run record of the run whose records lie in `folder`. */
export function runOf(folder: string): RunRecord {
  return JSON.parse(readFileSync(join(folder, RECORDS.run), "utf-8")) as RunRecord;
}

/**
 * Gives each check that the run whose records lie in `folder` fails, the first place of each, in
 * the order of CHECKS; none where it ran as its case means.
 */
export function faultsOf(folder: string): Fault[] {
  const run = runOf(folder);
  const played = caseOf(run.case);
  return [
    cleanFault(run),
    endFault(run),
    orderFault(run, played.steps, linesOf<PageLine>(folder, RECORDS.page)),
    replayFault(
      recordingOf(played.slug),
      linesOf<ModLine>(folder, RECORDS.mod),
      run.end?.status === "passed",
    ),
  ].filter((fault) => fault !== undefined);
}
