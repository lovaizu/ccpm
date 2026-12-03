// The form of the record of Claude Code's real replies that record.ts writes in recorded/ and the
// double of the mod replays.
import { ID } from "./case";
import recorded from "./recorded/claude-code-2.1.334.json" with { type: "json" };

/**
 * Claude Code's reply to one message of case.ts: the message's `name`, the `prompt` that spot's
 * mod submitted, with case.ts's ID in place of the command's id, the sentence that the turn ended
 * with where it handed the message to a subagent, the `answer`, the subagent's report where it
 * handed it on and else the turn's last text, and each file that the turn changed, by its path
 * from the repository's top, with its text after the turn.
 */
export type Reply = {
  name: string;
  prompt: string;
  handoff?: string;
  answer: string;
  files: Record<string, string>;
};

/** The record: the Claude Code and the model that replied, how, and each reply in order. */
export type Recording = { claudeCode: string; model: string; how: string; replies: Reply[] };

/**
 * The record that the test replays. TypeScript reads a reply that changed no file as one whose
 * files may name the paths of another's with no text, so the record is read in this form.
 */
export const RECORDING = recorded as Recording;

/** Gives the recorded reply to the message `name` of case.ts. */
export function replyOf(name: string): Reply {
  const reply = RECORDING.replies.find((each) => each.name === name);
  if (reply === undefined) throw new Error(`the record holds no reply to the ${name}`);
  return reply;
}

/**
 * Gives the recorded reply to the prompt `text` that spot's mod submitted for the command `id`,
 * or none where no recorded Claude Code answered that prompt.
 */
export function replyTo(text: string, id: string): Reply | undefined {
  return RECORDING.replies.find((reply) => reply.prompt.replace(ID, id) === text);
}
