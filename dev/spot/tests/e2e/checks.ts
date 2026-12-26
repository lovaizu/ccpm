import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { join } from "node:path";
import { caseOf, type Case } from "./case";
import { parsed } from "../../../../plugins/spot/contract/message";
import { linesOf, ModLine, PageLine, RECORDS, RunRecord } from "./records";
import { answerTo, inProject, recordingOf, workOf, type Recording } from "./recorded";

export const CHECKS = {
  clean: "the run started from a fresh demo project, with no change and no work of spot's kept",
  ended: "the run ended by its own result, passed, failed, or timed out",
  order: "the user took the case's steps in order, and none after a Then that failed",
  replay:
    "the double gave each comment and reply the work recorded for it alone, each reply to the worker of its thread, replayed it in its recorded order to its end, the user's stop, or the run's end, gave each translation its recorded answer, and the server took each post",
} as const;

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

function meantOf(
  recording: Recording,
  project: string,
  id: string,
  name: string | null,
): unknown[] {
  if (name === null) return [{ kind: "posted", path: "/states", body: { id, state: "doing" } }];
  const work = workOf(recording, name);
  return [
    ...work.steps.flatMap((step): unknown[] =>
      "files" in step
        ? Object.keys(step.files).map((path) => ({ kind: "wrote", id, path }))
        : [{ kind: "posted", path: step.post, body: inProject({ id, ...step.body }, project) }],
    ),
    { kind: "handed over", id, note: work.note },
  ];
}

function doneFor(lines: ModLine[], id: string): { line: ModLine; index: number }[] {
  return lines.flatMap((line, index) => {
    const isStep =
      (line.kind === "posted" && line.path !== "/results" && line.body.id === id) ||
      ((line.kind === "wrote" || line.kind === "handed over") && line.id === id);
    return isStep ? [{ line, index }] : [];
  });
}

function shapeOf(line: ModLine): unknown {
  if (line.kind === "posted") {
    const { at: _at, status: _status, ...shape } = line;
    return shape;
  }
  const { at: _at, ...shape } = line;
  return shape;
}

function tookFault(recording: Recording, lines: ModLine[], took: Took): string | undefined {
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

function stoppedAt(lines: ModLine[], id: string): number {
  return lines.findIndex(
    (line) =>
      line.kind === "took" &&
      line.command === "stop" &&
      Array.isArray(line.params.exchanges) &&
      line.params.exchanges.includes(id),
  );
}

function isStoppedEnding(line: ModLine, id: string): boolean {
  return (
    line.kind === "posted" &&
    isDeepStrictEqual(
      { path: line.path, body: line.body },
      { path: "/endings", body: { id, stopped: true } },
    )
  );
}

function stepsFault(
  recording: Recording,
  project: string,
  lines: ModLine[],
  took: Took,
  hasEnded: boolean,
): { index: number; said: string } | undefined {
  const meant = meantOf(recording, project, took.id, took.work);
  const done = doneFor(lines, took.id);
  const stop = stoppedAt(lines, took.id);
  const last = done.at(-1);
  // A stop ends a work wherever it stands, so the recorded steps before it are all that were meant.
  if (stop >= 0 && last !== undefined && last.index > stop && isStoppedEnding(last.line, took.id)) {
    meant.splice(done.length - 1, meant.length, shapeOf(last.line));
  }
  for (const [step, { line, index }] of done.entries()) {
    if (!isDeepStrictEqual(shapeOf(line), meant[step])) {
      return { index, said: `${JSON.stringify(meant[step] ?? null).slice(0, 120)} was meant here` };
    }
  }
  if (!hasEnded || done.length >= meant.length) return undefined;
  return {
    index: last?.index ?? lines.indexOf(took),
    said: `the replay stopped before ${JSON.stringify(meant[done.length]).slice(0, 120)}`,
  };
}

type Command = Extract<ModLine, { kind: "took" }>;

function stopFault(lines: ModLine[], took: Command): string | undefined {
  const ids = Array.isArray(took.params.exchanges) ? took.params.exchanges : [];
  const after = lines.slice(lines.indexOf(took));
  const unended = ids.filter(
    (id) => typeof id !== "string" || !after.some((line) => isStoppedEnding(line, id)),
  );
  return unended.length === 0 ? undefined : `the double didn't end ${JSON.stringify(unended)}`;
}

function translationFault(
  recording: Recording,
  lines: ModLine[],
  took: Command,
): string | undefined {
  const answer = answerTo(recording, took.command, took.params);
  if (answer === undefined) return `the record holds no answer to this ${took.command}`;
  const posted = lines.flatMap((line) =>
    line.kind === "posted" && line.body.id === took.id
      ? [{ path: line.path, body: line.body }]
      : [],
  );
  const meant = [
    ...answer.parts.map((part) => ({ path: "/parts", body: { id: took.id, part } })),
    { path: "/results", body: { id: took.id, result: answer.result } },
  ];
  return isDeepStrictEqual(posted, meant)
    ? undefined
    : "the double didn't post the answer's recorded parts and result";
}

function commandFault(
  recording: Recording,
  lines: ModLine[],
  took: Command,
  passed: boolean,
): string | undefined {
  if (!passed) return undefined;
  if (took.command === "stop") return stopFault(lines, took);
  if (took.command !== "passage" && took.command !== "names") return undefined;
  return translationFault(recording, lines, took);
}

// A permission request's answer carries the user's decision, where every other has none.
function refusalOf(line: ModLine): string | undefined {
  if (line.kind !== "posted") return undefined;
  const meant = line.path === "/permissions" ? 200 : 204;
  return line.status === meant ? undefined : `the server answered ${line.path} with ${line.status}`;
}

// A run that passed saw each work to its end; one that failed may have stopped a replay midway.
function replayFault(
  recording: Recording,
  project: string,
  lines: ModLine[],
  passed: boolean,
): Fault | undefined {
  const at = (index: number, said: string): Fault => ({
    check: CHECKS.replay,
    place: `${RECORDS.mod}:${index + 1}`,
    said,
  });
  for (const [index, line] of lines.entries()) {
    const refused = refusalOf(line);
    if (refused !== undefined) return at(index, refused);
    if (line.kind === "took") {
      const said = commandFault(recording, lines, line, passed);
      if (said !== undefined) return at(index, said);
    }
    if (line.kind !== "started" && line.kind !== "sent") continue;
    const wrong = tookFault(recording, lines, line);
    if (wrong !== undefined) return at(index, wrong);
    const fault = stepsFault(recording, project, lines, line, passed);
    if (fault !== undefined) return at(fault.index, fault.said);
  }
  return undefined;
}

export function runOf(folder: string): RunRecord {
  const path = join(folder, RECORDS.run);
  return parsed(
    RunRecord,
    JSON.parse(readFileSync(path, "utf-8")),
    `${path} must be a run's record`,
  );
}

export function faultsOf(folder: string): Fault[] {
  const run = runOf(folder);
  const played = caseOf(run.case);
  return [
    cleanFault(run),
    endFault(run),
    orderFault(run, played.steps, linesOf(PageLine, folder, RECORDS.page)),
    replayFault(
      recordingOf(played.slug),
      run.project ?? "",
      linesOf(ModLine, folder, RECORDS.mod),
      run.end?.status === "passed",
    ),
  ].filter((fault) => fault !== undefined);
}
