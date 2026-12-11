// The form of the records of real runs of spot's workers that record.ts writes in recorded/, one for
// each case, and the double of the mod replays.
import goldenPath from "./recorded/golden-path/claude-code-2.1.345.json" with { type: "json" };
import prDiff from "./recorded/pr-diff/claude-code-2.1.345.json" with { type: "json" };
import question from "./recorded/question/claude-code-2.1.345.json" with { type: "json" };

/**
 * One step of a worker's work, `after` milliseconds from the work's start: a post of spot's mod to
 * the server, `post` with `body`, under the work's id, or `files` that the work changed by then,
 * each by its path from the repository's top, with its text.
 */
export type Step = { after: number } & (
  | { post: "/states" | "/messages" | "/endings"; body: Record<string, unknown> }
  | { files: Record<string, string> }
);

/**
 * The work on one message of a case of case.ts, by the message's `name`: `agent`, the id of the
 * worker that spot's mod started for the comment or sent the reply to; `asked`, what the mod gave
 * it, the comment's prompt or the reply's text; each step, in order; and `note`, the handover note
 * that the mod added to the session, empty where the work ended short.
 */
export type Work = { name: string; agent: string; asked: string; steps: Step[]; note: string };

/** A record: the Claude Code and the workers' model that ran, how, and each work in order. */
export type Recording = { claudeCode: string; model: string; how: string; works: Work[] };

/**
 * The record that the test replays for each case, by the case's slug, the rendered diff's that of
 * the pull request's diff, as it sends the same messages, and the lane's width's that of the golden
 * path, on the same demo project, though it sends none. TypeScript reads the record of a work that
 * changed no file as one whose files may name the paths of another's with no text, so each record
 * is read in this form.
 */
const RECORDINGS: Readonly<Record<string, Recording>> = {
  "golden-path": goldenPath as Recording,
  question: question as Recording,
  "pr-diff": prDiff as Recording,
  "pr-diff-rendered": prDiff as Recording,
  "lane-width": goldenPath as Recording,
};

/** Gives the record of the case whose slug is `slug`. */
export function recordingOf(slug: string): Recording {
  const recording = RECORDINGS[slug];
  if (recording === undefined) throw new Error(`no record holds the works of the case ${slug}`);
  return recording;
}

/** Gives the work on the message `name` of a case of case.ts that the record `recording` holds. */
export function workOf(recording: Recording, name: string): Work {
  const work = recording.works.find((each) => each.name === name);
  if (work === undefined) throw new Error(`the record holds no work on the ${name}`);
  return work;
}

/**
 * Gives the work of the record `recording` that the worker `agent` did on `asked`, what spot's mod
 * gave it, or none where no recorded worker did that work.
 */
export function workTo(recording: Recording, agent: string, asked: string): Work | undefined {
  return recording.works.find((work) => work.agent === agent && work.asked === asked);
}

/**
 * Gives the worker of the record `recording` that took the comment whose prompt is `prompt`, or
 * none where no recorded worker took it.
 */
export function workerOf(recording: Recording, prompt: string): string | undefined {
  return recording.works.find((work) => work.asked === prompt)?.agent;
}
