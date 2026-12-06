// Which source lines a part picked in an HTML file shown as it looks stands for: the lines from the
// start tag of the nearest element that the source writes for it to its end tag, or to where the
// browser ends it, as parse5, the parser of the HTML standard, reads the file.
import { parse, type DefaultTreeAdapterMap } from "parse5";
import type { LineRange } from "../../state/feedback";

// The lines of each element that the source writes under `node`, the content of a template among
// them, by where its start tag starts, as `<line>:<column>`.
function linesOfElements(
  node: DefaultTreeAdapterMap["parentNode"],
  lines: Map<string, LineRange>,
): Map<string, LineRange> {
  for (const child of node.childNodes) {
    if (!("tagName" in child)) continue;
    const place = child.sourceCodeLocation;
    // An element that the browser adds, such as a body that the source leaves out, has no place.
    if (place?.startTag) {
      const tag = place.startTag;
      // An element that the browser ends where the next line starts, as a paragraph that the next
      // element's start tag ends, ends on the line before.
      const end = place.endCol === 1 ? place.endLine - 1 : place.endLine;
      lines.set(`${tag.startLine}:${tag.startCol}`, { start: place.startLine, end });
    }
    linesOfElements("content" in child ? child.content : child, lines);
  }
  return lines;
}

/**
 * Gives the lines, counted from 1, that a part picked in the HTML file whose source is `text` stands
 * for, by `marks`, where the part and each element that holds it start, nearest first, each as
 * `<line>:<column>`: those of the first mark that starts an element of `text`, or undefined where
 * none does, as when the file changed after the page showed it.
 */
export function linesOfPart(text: string, marks: readonly string[]): LineRange | undefined {
  const lines = linesOfElements(parse(text, { sourceCodeLocationInfo: true }), new Map());
  for (const mark of marks) {
    const found = lines.get(mark);
    if (found) return found;
  }
  return undefined;
}
