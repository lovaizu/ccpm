// What Claude Code says at once in a thread while it's busy with a turn: what a tool-less fork of
// the session's own conversation is asked of a comment or reply of the page, and which of its
// replies goes to the thread.
import type { ModelForkResult } from "claude-code";

/**
 * Gives what the fork is asked of the page's prompt `prompt`. The prompt is quoted, so that no line
 * of the question reads as a prompt of the page, whose first line names the command's id.
 */
export function interimAsk(prompt: string): string {
  const quoted = prompt
    .split("\n")
    .map((line) => (line === "" ? ">" : `> ${line}`))
    .join("\n");
  return [
    "While you're at work on the turn above, this comment came in from spot's page. It waits until that turn ends:",
    quoted,
    "You have no tools here. Answer the user straight away, without thinking it over, in one or two short sentences of plain text in the language of the comment, speaking as yourself in the first person: say what you're busy with now, and that you'll answer the comment once that's done. Don't answer the comment itself.",
  ].join("\n\n");
}

/** Gives the fork's text for the thread, trimmed, or undefined where the fork gave none. */
export function interimText(forked: ModelForkResult): string | undefined {
  if (!forked.isAnswered) return undefined;
  const text = forked.text.trim();
  return text === "" ? undefined : text;
}
