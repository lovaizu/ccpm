// How the page names the place that a comment or a thread is on, as the prompt to the session names
// it too, in spot's hooks/commands.ts.
import type { LineRange } from "../../state/feedback";

/** Gives `line 5` or `lines 5-9` for `range`, or `the file` where it's undefined. */
export function nameOf(range: LineRange | undefined): string {
  if (range === undefined) return "the file";
  return range.start === range.end ? `line ${range.start}` : `lines ${range.start}-${range.end}`;
}
