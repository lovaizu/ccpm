import type { LineRange } from "../../../../../plugins/spot/contract/thread";
import { linePicker } from "../sheet/linePick";
import type { Frame } from "../sheet/textPick";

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
