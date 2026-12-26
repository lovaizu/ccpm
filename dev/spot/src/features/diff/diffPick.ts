// Which lines of the diff a pick of a line selects, on one side alone, as a comment's lines lie on
// one side of the diff, and which line each row of the unified diff shows, and whether a selection
// lies in the diff, for a mouse selection of text over them.
import type { LineRange } from "../../../../../plugins/spot/contract/thread";
import { linePicker } from "../sheet/linePick";
import type { Frame } from "../sheet/textPick";

/** As @pierre/diffs names the kinds of a line. */
type LineKind = "change-deletion" | "change-addition" | "context" | "context-expanded";

function sideOf(kind: string | undefined): "old" | "new" {
  return kind === "change-deletion" ? "old" : "new";
}

export function framesOfDiff(root: ParentNode): Frame[] {
  return [...root.querySelectorAll<HTMLElement>("[data-content] > [data-line]")].map((element) => {
    const line = Number(element.dataset.line);
    return { element, lines: { start: line, end: line, side: sideOf(element.dataset.lineType) } };
  });
}

// getComposedRanges() moves each end that lies in a shadow tree it wasn't given out to that tree's
// host, as the Selection API's steps say, so the caret in a thread's reply field, whose text lies in
// the field's own shadow tree in Chromium, comes as a range around the field, which isn't text that
// the user selected in the diff.
export function isInDiff(root: ShadowRoot, range: AbstractRange): boolean {
  return range.startContainer.getRootNode() === root || range.endContainer.getRootNode() === root;
}

export function diffPicker(): (lineFrom1: number, kind: LineKind, extending: boolean) => LineRange {
  const linesOf = linePicker();
  let picked: LineRange["side"];
  return (lineFrom1, kind, extending) => {
    const side = sideOf(kind);
    const sameSide = extending && side === picked;
    picked = side;
    return { ...linesOf(lineFrom1, sameSide, lineFrom1), side };
  };
}
