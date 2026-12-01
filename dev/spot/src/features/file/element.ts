// Which elements a rendered Markdown file holds, and which element of a file a comment or a thread
// lies beside: in the source view, the last line it's on, and in the rendered view, the element
// that holds that line, or the row of the cell it's on; and which lines the file marks while it's
// open.
import type { Code } from "mdast";
import { codeStartOf, leavesOf, type Leaf } from "../../elements/leaves";
import type { LineRange } from "../../state/feedback";

/** Gives whether `code`, a code block of rendered Markdown, shows as its diagram, not as code. */
export function isDiagram(code: Code): boolean {
  return code.lang === "mermaid";
}

// The lines that each element of `leaf` comes from: each line of the code of a code block that shows
// as code, as its lines are picked one by one, or else the lines of the whole block.
function elementsIn(leaf: Leaf, text: string): LineRange[] {
  if (leaf.type === "code" && !isDiagram(leaf)) {
    const start = codeStartOf(leaf, text);
    return leaf.value.split("\n").map((_, index) => ({ start: start + index, end: start + index }));
  }
  return [{ start: leaf.position?.start.line ?? 1, end: leaf.position?.end.line ?? 1 }];
}

/**
 * Gives the lines of `text`, Markdown as GitHub reads it, counted from 1, that each element of its
 * rendered view comes from, in their order down the text: each leaf block, as leaves.ts tells them,
 * but each line of the code of a code block that shows as code, not as its diagram; or [] where it
 * holds none, as in an empty text.
 */
export function elementsOf(text: string): LineRange[] {
  return leavesOf(text).flatMap((leaf) => elementsIn(leaf, text));
}

// The first line of the element of `elements` that `line` lies in, or of the last element before
// it, as a blank line between two lies in none, or of the first element for a line above every
// element, or 0, the file's header, where the file holds no element.
function elementHolding(elements: LineRange[], line: number): number {
  const before = elements.findLast((element) => element.start <= line) ?? elements[0];
  return before?.start ?? 0;
}

/**
 * Gives the element, by its line counted from 1, that what's on `lines` of a file of `length` lines
 * lies beside: the last of `lines`, or the file's last where the file has grown shorter since; or,
 * where `elements` is given, the lines that each element of the rendered file comes from in their
 * order, the first line of the element that holds that line, or of the last element before it, or
 * of the first element for a line above every element, but the line itself where `lines` is on a
 * cell, as a cell's thread lies beside its row; or 0, the file's header, where `lines` is
 * undefined, as for the whole file, or where the file holds no line or no element.
 */
export function elementOf(
  lines: LineRange | undefined,
  length: number,
  elements: LineRange[] | undefined,
): number {
  if (lines === undefined) return 0;
  const line = Math.min(lines.end, length);
  return elements === undefined || lines.cell !== undefined ? line : elementHolding(elements, line);
}

/**
 * Gives the lines that the file marks while a thread on `lines` is open beside `element`: from the
 * first of `lines`, or from `element` where it lies above them, to `element`, with the cell of
 * `lines` where it has one; or undefined where `lines` is undefined, as for a thread on the whole
 * file.
 */
export function markedOf(lines: LineRange | undefined, element: number): LineRange | undefined {
  if (lines === undefined) return undefined;
  return { ...lines, start: Math.min(lines.start, element), end: element };
}
