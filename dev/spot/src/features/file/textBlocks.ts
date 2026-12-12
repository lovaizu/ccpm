// Which blocks a text file reads in: each paragraph, its lines between blank lines, as a reader of
// the text takes them, so that each block goes to be translated, and a comment points to its lines,
// as a Markdown file's paragraph does.

export type TextBlock = { text: string; linesFrom1: { start: number; end: number } };

export function blocksOf(lines: string[]): TextBlock[] {
  const blocks: TextBlock[] = [];
  let open: TextBlock | undefined;
  lines.forEach((line, index) => {
    const number = index + 1;
    if (line.trim() === "") {
      open = undefined;
    } else if (open === undefined) {
      open = { text: line, linesFrom1: { start: number, end: number } };
      blocks.push(open);
    } else {
      open.text += `\n${line}`;
      open.linesFrom1.end = number;
    }
  });
  return blocks;
}
