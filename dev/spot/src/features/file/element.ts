// Which element of a file a comment or a thread lies beside: in the source view, the last line it's
// on, and in the rendered view, the block that holds that line; and which lines the file marks
// while it's open.
import type { LineRange } from "../../state/feedback";

// The last line of the block of `blocks` that `line` lies in, or of the last block before it, as a
// blank line between two lies in none, or of the first block for a line above every block, or 0,
// the file's header, where the file holds no block.
function blockOf(blocks: LineRange[], line: number): number {
  const before = blocks.findLast((block) => block.start <= line) ?? blocks[0];
  return before?.end ?? 0;
}

/**
 * Gives the element, by its line counted from 1, that what's on `lines` of a file of `length` lines
 * lies beside: the last of `lines`, or the file's last where the file has grown shorter since; or,
 * where `blocks` is given, the lines that each block of the rendered file comes from in their order,
 * the last line of the block that holds that line, or of the last block before it, or of the first
 * block for a line above every block; or 0, the file's header, where `lines` is undefined, as for
 * the whole file, or where the file holds no line or no block.
 */
export function elementOf(
  lines: LineRange | undefined,
  length: number,
  blocks: LineRange[] | undefined,
): number {
  if (lines === undefined) return 0;
  const line = Math.min(lines.end, length);
  return blocks === undefined ? line : blockOf(blocks, line);
}

/**
 * Gives the lines that the file marks while a thread on `lines` is open beside `element`: from the
 * first of `lines`, or from `element` where it lies above them, to `element`; or undefined where
 * `lines` is undefined, as for a thread on the whole file.
 */
export function markedOf(lines: LineRange | undefined, element: number): LineRange | undefined {
  if (lines === undefined) return undefined;
  return { start: Math.min(lines.start, element), end: element };
}
