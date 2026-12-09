// Which lines of the diff a pick of a line selects: the line alone, on its side, or, with Shift held,
// the lines on that side from the one picked before to this one, as a comment's lines lie on one
// side of the diff.
import type { LineRange } from "../../state/feedback";
import { linePicker } from "../file/linePick";

/**
 * The kind of a line of the diff, as @pierre/diffs names it: a removed line, an added one, or one
 * unchanged, shown or expanded.
 */
type LineKind = "change-deletion" | "change-addition" | "context" | "context-expanded";

/**
 * Gives the function that tells the lines that a pick of the line numbered `line` on its side, of
 * the kind `kind`, selects, with their side: `old` for a removed line, `new` for any other. That is
 * `line` alone, where `extending` is false, or where the line picked before lies on the other side
 * or none was; or, where `extending` is true, as with Shift held, the lines from the line picked
 * before to `line`. Each function given keeps the line picked before of its own.
 */
export function diffPicker(): (line: number, kind: LineKind, extending: boolean) => LineRange {
  const linesOf = linePicker();
  // The side of the line picked before, which a pick with Shift extends from only on that side.
  let picked: LineRange["side"];
  return (line, kind, extending) => {
    const side = kind === "change-deletion" ? "old" : "new";
    const sameSide = extending && side === picked;
    picked = side;
    return { ...linesOf(line, sameSide, line), side };
  };
}
