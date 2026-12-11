// Which lines of the diff a pick of a line selects: the line alone, on its side, or, with Shift held,
// the lines on that side from the one picked before to this one, as a comment's lines lie on one
// side of the diff; and which line, on which side, each row of the unified diff shows, for a mouse
// selection of text over them.
import type { LineRange } from "../../state/feedback";
import { linePicker } from "../file/linePick";
import type { Frame } from "../file/textPick";

/**
 * The kind of a line of the diff, as @pierre/diffs names it: a removed line, an added one, or one
 * unchanged, shown or expanded.
 */
type LineKind = "change-deletion" | "change-addition" | "context" | "context-expanded";

function sideOf(kind: string | undefined): "old" | "new" {
  return kind === "change-deletion" ? "old" : "new";
}

/**
 * Gives each row of the unified diff that @pierre/diffs draws in `root`, its shadow tree, in their
 * order, with its line: the number that the row carries on its side, `old` for a removed line, `new`
 * for any other.
 */
export function framesOfDiff(root: ParentNode): Frame[] {
  return [...root.querySelectorAll<HTMLElement>("[data-content] > [data-line]")].map((element) => {
    const line = Number(element.dataset.line);
    return { element, lines: { start: line, end: line, side: sideOf(element.dataset.lineType) } };
  });
}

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
    const side = sideOf(kind);
    const sameSide = extending && side === picked;
    picked = side;
    return { ...linesOf(line, sameSide, line), side };
  };
}
