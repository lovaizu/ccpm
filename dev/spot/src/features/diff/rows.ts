import { FILE_HEADER } from "../sheet/kind";
import type { LineRange } from "../../../../../plugins/spot/contract/thread";
import { countOn, hunksOf } from "../sheet/patch";

export type Row = { side: "old" | "new"; lineFrom1: number };

function countOf(text: string): number {
  if (text === "") return 0;
  return text.split("\n").length - (text.endsWith("\n") ? 1 : 0);
}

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

export function rowFrom1Of(rows: Row[], lines: LineRange | undefined): number {
  if (lines === undefined) return FILE_HEADER;
  return rows.findIndex((row) => row.side === lines.side && row.lineFrom1 === lines.end) + 1;
}
