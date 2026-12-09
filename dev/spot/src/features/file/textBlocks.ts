// Which blocks a plain-text file reads in: each paragraph, its lines between blank lines, as a
// reader of the text takes them, so that each block goes to be translated, and a comment points to
// its lines, as a Markdown file's paragraph does.

/** A block of a plain-text file: its text, its lines joined, and its first and last lines from 1. */
export type TextBlock = { text: string; lines: { start: number; end: number } };

/**
 * Gives the blocks of the file whose lines are `lines`, in their order down the file: each run of
 * lines that holds more than space, its lines as written; or [] where it has none, as a file of
 * blank lines alone.
 */
export function blocksOf(lines: string[]): TextBlock[] {
  const blocks: TextBlock[] = [];
  // The block that the line before ran in, or undefined after a blank line.
  let open: TextBlock | undefined;
  lines.forEach((line, index) => {
    const number = index + 1;
    if (line.trim() === "") {
      open = undefined;
    } else if (open === undefined) {
      open = { text: line, lines: { start: number, end: number } };
      blocks.push(open);
    } else {
      open.text += `\n${line}`;
      open.lines.end = number;
    }
  });
  return blocks;
}
