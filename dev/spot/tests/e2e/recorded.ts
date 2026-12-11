// The form of the records of Claude Code's real replies that record.ts writes in recorded/, one for
// each case, and the double of the mod replays.
import { ID } from "./case";
import goldenPath from "./recorded/golden-path/claude-code-2.1.341.json" with { type: "json" };
import prDiff from "./recorded/pr-diff/claude-code-2.1.341.json" with { type: "json" };
import question from "./recorded/question/claude-code-2.1.341.json" with { type: "json" };

/**
 * Claude Code's reply to one message of a case of case.ts: the message's `name`, the `prompt` that
 * spot's mod submitted, with case.ts's ID in place of the command's id, and the `answer`, the last
 * text of the turn that the page's thread shows. Where the prompt's turn handed the message to a
 * subagent, `handoff` is the sentence that turn ended with, `report` the subagent's report, and the
 * answer that of the turn that the report came back in. `files` holds each file that the turns and
 * the subagent changed, by its path from the repository's top, with its text after them.
 */
export type Reply = {
  name: string;
  prompt: string;
  handoff?: string;
  report?: string;
  answer: string;
  files: Record<string, string>;
};

/** A record: the Claude Code and the model that replied, how, and each reply in order. */
export type Recording = { claudeCode: string; model: string; how: string; replies: Reply[] };

/**
 * The record that the test replays for each case, by the case's slug, the rendered diff's that of
 * the pull request's diff, as it sends the same messages, and the lane's width's that of the golden
 * path, on the same demo project, though it sends none. TypeScript reads a reply that changed no
 * file as one whose files may name the paths of another's with no text, so each record is read in
 * this form.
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
  if (recording === undefined) throw new Error(`no record holds the replies of the case ${slug}`);
  return recording;
}

/** Gives the reply to the message `name` of a case of case.ts that the record `recording` holds. */
export function replyOf(recording: Recording, name: string): Reply {
  const reply = recording.replies.find((each) => each.name === name);
  if (reply === undefined) throw new Error(`the record holds no reply to the ${name}`);
  return reply;
}

/**
 * Gives the reply of the record `recording` to the prompt `text` that spot's mod submitted for the
 * command `id`, or none where no recorded Claude Code answered that prompt.
 */
export function replyTo(recording: Recording, text: string, id: string): Reply | undefined {
  return recording.replies.find((reply) => reply.prompt.replace(ID, id) === text);
}
