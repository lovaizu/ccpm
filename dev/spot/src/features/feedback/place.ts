// How the page names the place that a comment or a thread is on, as the prompt to the session names
// it too, in spot's hooks/commands.ts.
import type { LineRange } from "../../state/feedback";

/** Gives `line 5` or `lines 5-9` for `range`, or `the file` where it's undefined. */
export function nameOf(range: LineRange | undefined): string {
  if (range === undefined) return "the file";
  return range.start === range.end ? `line ${range.start}` : `lines ${range.start}-${range.end}`;
}

/** Gives `line 5` for the element on line 5, or `the file` for 0, the file's header. */
export function nameOfElement(line: number): string {
  return nameOf(line === 0 ? undefined : { start: line, end: line });
}
