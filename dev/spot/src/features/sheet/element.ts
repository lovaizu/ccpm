import { FILE_HEADER } from "./kind";
import {
  codeStartFrom1Of,
  drawingOf,
  type Leaf,
  linesFrom1Of,
  treeOf,
} from "../../elements/markdownView/leaves";
import { renderedOf } from "../../elements/markdownView/rendered";
import type { LineRange } from "../../../../../plugins/spot/contract/thread";

const NO_LABELS = { footnotes: "", backToReference: () => "" };

export type Element = { lines: LineRange; atFrom1: number };

function elementsIn(leaf: Leaf, text: string): Element[] {
  const block = linesFrom1Of(leaf);
  if (leaf.type !== "code" || drawingOf(leaf) !== undefined) {
    return [{ lines: block, atFrom1: block.start }];
  }
  const first = codeStartFrom1Of(leaf, text);
  const count = leaf.value.split("\n").length;
  return Array.from({ length: count }, (_, index) => {
    const at = first + index;
    return {
      lines: {
        start: index === 0 ? block.start : at,
        end: index === count - 1 ? Math.max(block.end, at) : at,
      },
      atFrom1: at,
    };
  });
}

export function leavesShownIn(text: string): Leaf[] {
  return renderedOf(treeOf(text), text, NO_LABELS).shownLeaves;
}

export function elementsOf(text: string): Element[] {
  return leavesShownIn(text).flatMap((leaf) => elementsIn(leaf, text));
}

function elementHolding(elements: Element[], line: number): number {
  const before = elements.findLast((element) => element.lines.start <= line) ?? elements[0];
  return before?.atFrom1 ?? 0;
}

export function elementLineFrom1Of(
  lines: LineRange | undefined,
  length: number,
  elements: Element[] | undefined,
): number {
  if (lines === undefined) return FILE_HEADER;
  const line = Math.min(lines.jsonPath === undefined ? lines.end : lines.start, length);
  return elements === undefined || lines.cell !== undefined ? line : elementHolding(elements, line);
}

export function markedOf(lines: LineRange | undefined, atFrom1: number): LineRange | undefined {
  if (lines === undefined) return undefined;
  return { ...lines, start: Math.min(lines.start, atFrom1), end: atFrom1 };
}
