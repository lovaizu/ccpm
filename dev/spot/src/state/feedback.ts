// What a comment on a file's lines carries to the Claude Code session, which takes it as a prompt.
import { ask } from "./commands";

/** The lines a comment is on, from `start` to `end`, both counted from 1 and `start` no later. */
export type LineRange = { start: number; end: number };

/**
 * Sends `text` to the session as a prompt that names the file at `path`, from the working folder,
 * and its lines in `range`, and resolves once the session has taken it. Throws what `ask()` of commands.ts
 * throws.
 */
export async function comment(path: string, range: LineRange, text: string): Promise<void> {
  await ask("comment", { path, start: range.start, end: range.end, comment: text });
}
