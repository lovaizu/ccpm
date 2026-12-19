// Which elements a rendered Markdown file or a text file shown by its paragraphs holds, which of
// them a comment or a thread lies beside, and which lines the file marks while it's open.
import {
  codeStartFrom1Of,
  drawingOf,
  type Leaf,
  linesFrom1Of,
  treeOf,
} from "../../elements/leaves";
import { renderedOf } from "../../elements/rendered";
import type { LineRange } from "../../state/feedback";
import { blocksOf } from "./textBlocks";

// The words of the rendered elements, which show nowhere here, as only which leaves show counts.
const NO_LABELS = { footnotes: "", backToReference: () => "" };

/** `atFrom1` is the element's first line that shows, which its frame carries as `data-line`. */
export type Element = { lines: LineRange; atFrom1: number };

// A code block that shows as code is picked line by line, its first and last elements holding its
// fences, which show nothing of their own.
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
  return renderedOf(treeOf(text), text, NO_LABELS).shown;
}

export function elementsOf(text: string): Element[] {
  return leavesShownIn(text).flatMap((leaf) => elementsIn(leaf, text));
}

export function textElementsOf(lines: string[]): Element[] {
  return blocksOf(lines).map((block) => ({
    lines: block.linesFrom1,
    atFrom1: block.linesFrom1.start,
  }));
}

function elementHolding(elements: Element[], line: number): number {
  const before = elements.findLast((element) => element.lines.start <= line) ?? elements[0];
  return before?.atFrom1 ?? 0;
}

/**
 * `length` is the file's count of lines, and `elements` is undefined for a file shown line by line.
 * Lines that no element holds lie beside the last element before them, as a blank line between two
 * lies in none, and a cell's thread lies beside its row. 0 is the file's header.
 */
export function elementLineFrom1Of(
  lines: LineRange | undefined,
  length: number,
  elements: Element[] | undefined,
): number {
  if (lines === undefined) return 0;
  // A part of a JSON file holds the parts within it, so its thread lies beside its own first line.
  const line = Math.min(lines.jsonPath === undefined ? lines.end : lines.start, length);
  return elements === undefined || lines.cell !== undefined ? line : elementHolding(elements, line);
}

/** `atFrom1` may lie below `lines`, as a code block's first line lies below its opening fence. */
export function markedOf(lines: LineRange | undefined, atFrom1: number): LineRange | undefined {
  if (lines === undefined) return undefined;
  return { ...lines, start: Math.min(lines.start, atFrom1), end: atFrom1 };
}
