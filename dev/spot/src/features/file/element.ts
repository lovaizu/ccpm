// Which leaf blocks and elements a rendered Markdown file holds, and which element of a file a
// comment or a thread lies beside: in the source view, the last line it's on, and in the rendered
// view, the element that holds that line, or the row of the cell it's on; and which lines the file
// marks while it's open.
import { codeStartOf, drawingOf, type Leaf, treeOf } from "../../elements/leaves";
import { renderedOf } from "../../elements/rendered";
import type { LineRange } from "../../state/feedback";

// The words of the rendered elements, which show nowhere here, as only which leaves show counts.
const NO_LABELS = { footnotes: "", backToReference: () => "" };

/**
 * An element of the rendered file: `lines`, the lines of the text that it holds, and `at`, the line
 * that it's known by, its first line that shows, which its frame carries as `data-line`.
 */
type Element = { lines: LineRange; at: number };

// The elements of `leaf`: each line of the code of a code block that shows as code, not drawn, as
// its lines are picked one by one, its first line holding the opening fence and its last the
// closing one, which show nothing of their own; or else the whole block.
function elementsIn(leaf: Leaf, text: string): Element[] {
  const block = {
    start: leaf.position?.start.line ?? /* istanbul ignore next -- treeOf() places each leaf */ 1,
    end: leaf.position?.end.line ?? /* istanbul ignore next -- treeOf() places each leaf */ 1,
  };
  if (leaf.type !== "code" || drawingOf(leaf) !== undefined) {
    return [{ lines: block, at: block.start }];
  }
  const first = codeStartOf(leaf, text);
  const count = leaf.value.split("\n").length;
  return Array.from({ length: count }, (_, index) => {
    const at = first + index;
    return {
      lines: {
        start: index === 0 ? block.start : at,
        end: index === count - 1 ? Math.max(block.end, at) : at,
      },
      at,
    };
  });
}

/**
 * Gives each leaf block of `text`, Markdown as GitHub reads it, that shows rendered, as rendered.ts
 * tells them, in their order down the text; or [] where it holds none, as in an empty text.
 */
export function leavesShownIn(text: string): Leaf[] {
  return renderedOf(treeOf(text), text, NO_LABELS).shown;
}

/**
 * Gives each element of the rendered view of `text`, Markdown as GitHub reads it, in their order
 * down the text: each leaf block that shows, as rendered.ts tells them, but each line of the code
 * of a code block that shows as code, not drawn as a diagram or a formula, the fences with its
 * first and its last line; or [] where it holds none, as in an empty text.
 */
export function elementsOf(text: string): Element[] {
  return leavesShownIn(text).flatMap((leaf) => elementsIn(leaf, text));
}

// The line that the element of `elements` that `line` lies in is known by, or that of the last
// element before it, as a blank line between two lies in none, or that of the first element for a
// line above every element, or 0, the file's header, where the file holds no element.
function elementHolding(elements: Element[], line: number): number {
  const before = elements.findLast((element) => element.lines.start <= line) ?? elements[0];
  return before?.at ?? 0;
}

/**
 * Gives the element, by its line counted from 1, that what's on `lines` of a file of `length` lines
 * lies beside: the last of `lines`, or the file's last where the file has grown shorter since; or,
 * where `elements` is given, the elements of the rendered file in their order, as elementsOf()
 * gives them, the line that the element that holds that line is known by, or that of the last
 * element before it, or of the first element for a line above every element, but the line itself
 * where `lines` is on a cell, as a cell's thread lies beside its row; or 0, the file's header,
 * where `lines` is undefined, as for the whole file, or where the file holds no line or no element.
 */
export function elementOf(
  lines: LineRange | undefined,
  length: number,
  elements: Element[] | undefined,
): number {
  if (lines === undefined) return 0;
  const line = Math.min(lines.end, length);
  return elements === undefined || lines.cell !== undefined ? line : elementHolding(elements, line);
}

/**
 * Gives the lines that the file marks while a thread on `lines` is open beside `element`: from the
 * first of `lines`, or from `element` where it lies above them, to `element`, which may lie below
 * them, as a code block's first line lies below its opening fence, with the cell of
 * `lines` where it has one; or undefined where `lines` is undefined, as for a thread on the whole
 * file.
 */
export function markedOf(lines: LineRange | undefined, element: number): LineRange | undefined {
  if (lines === undefined) return undefined;
  return { ...lines, start: Math.min(lines.start, element), end: element };
}
