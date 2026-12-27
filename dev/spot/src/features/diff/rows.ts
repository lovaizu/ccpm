// Which rows the unified diff of a file shows, in their order down the diff, and which row a comment
// or a thread on its lines lies beside.
import type { LineRange } from "../../../../../plugins/spot/contract/thread";
import { countOn, hunksOf } from "../sheet/patch";

/**
 * `old` numbers a line in the file where the branch left the pull request's base branch, and `new`
 * in the working tree.
 */
export type Row = { side: "old" | "new"; lineFrom1: number };

function countOf(text: string): number {
  if (text === "") return 0;
  return text.split("\n").length - (text.endsWith("\n") ? 1 : 0);
}

/** `whole` brings in the unchanged lines that the diff leaves out, as the user can expand them. */
export function rowsOf(diff: string, whole?: string): Row[] {
  const rows: Row[] = [];
  let next = 1;
  const leftOut = (last: number) => {
    if (whole === undefined) return;
    while (next <= last) rows.push({ side: "new", lineFrom1: next++ });
  };
  const hunks = hunksOf(diff);
  for (const hunk of hunks) {
    leftOut(hunk.new - 1);
    for (const line of hunk.lines) {
      rows.push(
        line.kind === "removed"
          ? { side: "old", lineFrom1: line.old }
          : { side: "new", lineFrom1: line.new },
      );
    }
    next = hunk.new + countOn(hunk, "new");
  }
  if (hunks.length > 0) leftOut(countOf(whole ?? ""));
  return rows;
}

/**
 * 0 is the file's header, for lines that no row holds, as once a fix has taken them out of the
 * diff.
 */
export function rowFrom1Of(rows: Row[], lines: LineRange | undefined): number {
  if (lines === undefined) return 0;
  return rows.findIndex((row) => row.side === lines.side && row.lineFrom1 === lines.end) + 1;
}
