// Which rows the unified diff of a file shows, in their order down the diff, and which row a comment
// or a thread on its lines lies beside.
import type { LineRange } from "../../state/feedback";
import { hunksOf } from "./patch";

/**
 * A row of the diff: a line of one side, `old` for a removed line, by its number in the file where
 * the branch left the pull request's base branch, or `new` for an added or unchanged line, by its
 * number in the working tree.
 */
export type Row = { side: "old" | "new"; line: number };

// The count of lines of `text`, a file's whole text, whose last line may end in a newline.
function countOf(text: string): number {
  if (text === "") return 0;
  return text.split("\n").length - (text.endsWith("\n") ? 1 : 0);
}

/**
 * Gives the rows of `diff`, a file's unified diff as git writes it, in their order: each removed
 * line on the old side, and each added or unchanged line on the new, each by its number on that
 * side, the lines of its header and git's notes of a missing newline at the end aside; or [] for a
 * diff of no hunk, as "". Where `whole`, the file's whole text on the new side, is given, the rows
 * hold too each unchanged line that the diff leaves out, before, between, and after its hunks, on
 * the new side, where the user can expand it.
 */
export function rowsOf(diff: string, whole?: string): Row[] {
  const rows: Row[] = [];
  // The number of the next line of the new side that no hunk has shown.
  let next = 1;
  // The new side's lines from `next` up to `last` that the diff leaves out, where `whole` is given.
  const leftOut = (last: number) => {
    if (whole === undefined) return;
    while (next <= last) rows.push({ side: "new", line: next++ });
  };
  const hunks = hunksOf(diff);
  for (const hunk of hunks) {
    leftOut(hunk.new - 1);
    for (const line of hunk.lines) {
      rows.push(
        line.kind === "removed" ? { side: "old", line: line.old } : { side: "new", line: line.new },
      );
    }
    next = hunk.new + hunk.lines.filter((line) => line.kind !== "removed").length;
  }
  if (hunks.length > 0) leftOut(countOf(whole ?? ""));
  return rows;
}

/**
 * Gives the row, counted from 1 down `rows`, as rowsOf() gives them, that what's on `lines` lies
 * beside: the row of their last line on their side; or 0, the file's header, where `lines` is
 * undefined, as for the whole file, or where no row holds that line, as once a fix has taken it out
 * of the diff or of the file.
 */
export function rowOf(rows: Row[], lines: LineRange | undefined): number {
  if (lines === undefined) return 0;
  return rows.findIndex((row) => row.side === lines.side && row.line === lines.end) + 1;
}
