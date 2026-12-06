// Which rows the unified diff of a file shows, in their order down the diff, and which row a comment
// or a thread on its lines lies beside.
import type { LineRange } from "../../state/feedback";

/**
 * A row of the diff: a line of one side, `old` for a removed line, by its number in the file where
 * the branch left the pull request's base branch, or `new` for an added or unchanged line, by its
 * number in the working tree.
 */
export type Row = { side: "old" | "new"; line: number };

// The header of a hunk, which gives the first line of each side, as git writes it.
const HUNK = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/;

/**
 * Gives the rows of `diff`, a file's unified diff as git writes it, in their order: each removed
 * line on the old side, and each added or unchanged line on the new, each by its number on that
 * side, the lines of its header and git's notes of a missing newline at the end aside; or [] for a
 * diff of no hunk, as "".
 */
export function rowsOf(diff: string): Row[] {
  const rows: Row[] = [];
  // The number of the next line of each side, from the header of the hunk that holds it.
  let oldLine = 0;
  let newLine = 0;
  let inHunk = false;
  for (const line of diff.split("\n")) {
    const hunk = HUNK.exec(line);
    if (hunk !== null) {
      [oldLine, newLine, inHunk] = [Number(hunk[1]), Number(hunk[2]), true];
      continue;
    }
    // The lines before the first hunk are the header, whose names of the file start with - and +.
    if (!inHunk) continue;
    if (line.startsWith("-")) {
      rows.push({ side: "old", line: oldLine++ });
    } else if (line.startsWith("+")) {
      rows.push({ side: "new", line: newLine++ });
    } else if (line.startsWith(" ")) {
      // An unchanged line is on both sides, so it moves the old side on too.
      oldLine++;
      rows.push({ side: "new", line: newLine++ });
    }
  }
  return rows;
}

/**
 * Gives the row, counted from 1 down `rows`, as rowsOf() gives them, that what's on `lines` lies
 * beside: the row of their last line on their side; or 0, the file's header, where `lines` is
 * undefined, as for the whole file, or where no row holds that line, as once a fix has taken it out
 * of the diff.
 */
export function rowOf(rows: Row[], lines: LineRange | undefined): number {
  if (lines === undefined) return 0;
  return rows.findIndex((row) => row.side === lines.side && row.line === lines.end) + 1;
}
