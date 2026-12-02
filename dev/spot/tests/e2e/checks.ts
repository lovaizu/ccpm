// The checks that a run of the E2E test ran as the case means, read from its records alone: it
// started clean, ended by its own result, took the case's steps in order, and its double of the mod
// replayed each recorded reply as the mod posts it. report.ts counts only the runs that pass them.
import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { join } from "node:path";
import { ID, STEPS } from "./case";
import { RECORDS, type ModLine, type PageLine, type RunRecord } from "./records";
import { RECORDING, replyOf } from "./recorded";

/** Each check, by what a run that runs as meant does. */
export const CHECKS = {
  clean: "the run started from a fresh demo project, with no change and no work of spot's kept",
  ended: "the run ended by its own result, passed, failed, or timed out",
  order: "the user took the case's steps in order, and none after a Then that failed",
  replay:
    "the double gave each prompt the reply recorded for it alone, posted as the mod posts it, and the server took each post",
} as const;

/** Where a run went otherwise than the case means: the check, the place in its records, and how. */
export type Fault = { check: string; place: string; said: string };

// The record `file` of the run in `folder`, one value of JSON for each line, by its line number.
function linesOf<Line>(folder: string, file: string): Line[] {
  return readFileSync(join(folder, file), "utf-8")
    .split("\n")
    .filter((line) => line !== "")
    .map((line) => JSON.parse(line) as Line);
}

function cleanFault(run: RunRecord): Fault | undefined {
  if (run.start.isClean && !run.start.isWorkKept) return undefined;
  return { check: CHECKS.clean, place: `${RECORDS.run}:start`, said: JSON.stringify(run.start) };
}

function endFault(run: RunRecord): Fault | undefined {
  const status = run.end?.status;
  if (status === "passed" || status === "failed" || status === "timedOut") return undefined;
  return { check: CHECKS.ended, place: `${RECORDS.run}:end`, said: `ended as ${status ?? "none"}` };
}

function orderFault(run: RunRecord, lines: PageLine[]): Fault | undefined {
  const at = (index: number, said: string): Fault => ({
    check: CHECKS.order,
    place: `${RECORDS.page}:${index + 1}`,
    said,
  });
  for (const [index, line] of lines.entries()) {
    if (index > 0 && lines[index - 1]?.passed === false) {
      return at(index, `"${line.name}" came after a step that failed`);
    }
    const meant = STEPS[index]?.name;
    if (line.name !== meant) return at(index, `"${line.name}" came where "${meant}" was meant`);
  }
  if (run.end?.status === "passed" && lines.length < STEPS.length) {
    return at(lines.length, `the run passed with "${STEPS[lines.length]?.name}" not taken`);
  }
  return undefined;
}

// A line of the double's record without its time and the server's status, which replayFault checks
// for every post.
type Shape = Record<string, unknown>;
function shapeOf(line: ModLine | undefined): Shape | undefined {
  if (line === undefined) return undefined;
  const { at: _at, ...shape } = line;
  if ("status" in shape) delete (shape as Shape).status;
  return shape;
}

// What the mod posts once it takes the prompt `id`, by hooks/register.ts, with the recorded reply
// `name`, or with none.
function replayOf(id: string, name: string | null): Shape[] {
  const taken = { kind: "posted", path: "/results", body: { id, result: { submitted: true } } };
  if (name === null) return [taken];
  const reply = replyOf(name);
  return [
    { kind: "posted", path: "/session", body: { isBusy: true } },
    { kind: "posted", path: "/progress", body: { id, progress: "running" } },
    taken,
    ...Object.keys(reply.files).map((path) => ({ kind: "wrote", path })),
    { kind: "posted", path: "/session", body: { isBusy: false } },
    ...(reply.handoff === undefined
      ? []
      : [{ kind: "posted", path: "/handoffs", body: { id, handoff: reply.handoff } }]),
    { kind: "posted", path: "/answers", body: { id, answer: reply.answer } },
  ];
}

// The fault of the double's lines that follow the prompt at `index`, against what the mod posts.
function promptFault(lines: ModLine[], index: number): Fault | undefined {
  const prompt = lines[index] as Extract<ModLine, { kind: "prompt" }>;
  const at = (where: number, said: string): Fault => ({
    check: CHECKS.replay,
    place: `${RECORDS.mod}:${where + 1}`,
    said,
  });
  const recorded = RECORDING.replies.find(
    (reply) => reply.prompt.replace(ID, prompt.id) === prompt.text,
  );
  if ((recorded?.name ?? null) !== prompt.reply) {
    return at(
      index,
      `the prompt got the reply ${prompt.reply}, where the record holds ${recorded?.name ?? "none"}`,
    );
  }
  for (const [step, meant] of replayOf(prompt.id, prompt.reply).entries()) {
    if (!isDeepStrictEqual(shapeOf(lines[index + 1 + step]), meant)) {
      return at(index + 1 + step, `${JSON.stringify(meant).slice(0, 120)} was meant here`);
    }
  }
  return undefined;
}

function replayFault(lines: ModLine[]): Fault | undefined {
  for (const [index, line] of lines.entries()) {
    if (line.kind === "posted" && line.status !== 204) {
      return {
        check: CHECKS.replay,
        place: `${RECORDS.mod}:${index + 1}`,
        said: `the server answered ${line.path} with ${line.status}`,
      };
    }
    const fault = line.kind === "prompt" ? promptFault(lines, index) : undefined;
    if (fault !== undefined) return fault;
  }
  return undefined;
}

/**
 * Gives each check that the run whose records lie in `folder` fails, the first place of each, in
 * the order of CHECKS; none where it ran as the case means.
 */
export function faultsOf(folder: string): Fault[] {
  const run = JSON.parse(readFileSync(join(folder, RECORDS.run), "utf-8")) as RunRecord;
  return [
    cleanFault(run),
    endFault(run),
    orderFault(run, linesOf<PageLine>(folder, RECORDS.page)),
    replayFault(linesOf<ModLine>(folder, RECORDS.mod)),
  ].filter((fault) => fault !== undefined);
}
