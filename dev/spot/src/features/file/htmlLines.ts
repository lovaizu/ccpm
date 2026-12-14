// TODO(rn@ccpm): moves to features/kinds/html/.
// Which source lines a part picked, or text selected, in an HTML file shown as it looks stands for,
// as parse5, the parser of the HTML standard, reads the file.
import { parse, type DefaultTreeAdapterMap } from "parse5";
import type { LineRange } from "../../state/feedback";

/**
 * `changed` stands for a file that changed after the frame showed it, whose marks may name other
 * elements now.
 */
export type Part = { kind: "lines"; range: LineRange } | { kind: "changed" } | { kind: "outside" };

// By where each start tag starts, as `<line>:<column>`, the form of spot's server/marks.ts's MARK.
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

// Split as spot's scripts/file.ts splits the file for the page.
function holdsLines(shown: string, lines: readonly string[]): boolean {
  const split = shown.split(/\r?\n/);
  // The line ending of the last line starts no line of its own.
  if (split.at(-1) === "") split.pop();
  return split.length === lines.length && split.every((line, index) => line === lines[index]);
}

export function partOf(lines: readonly string[], shown: string, marks: readonly string[]): Part {
  if (!holdsLines(shown, lines)) return { kind: "changed" };
  const ranges = linesOfElements(parse(shown, { sourceCodeLocationInfo: true }), new Map());
  for (const mark of marks) {
    const range = ranges.get(mark);
    if (range) return { kind: "lines", range };
  }
  return { kind: "outside" };
}

export function spanOf(
  lines: readonly string[],
  shown: string,
  first: readonly string[],
  last: readonly string[],
): Part {
  const from = partOf(lines, shown, first);
  const to = partOf(lines, shown, last);
  if (from.kind !== "lines") return to;
  if (to.kind !== "lines") return from;
  return {
    kind: "lines",
    range: {
      start: Math.min(from.range.start, to.range.start),
      end: Math.max(from.range.end, to.range.end),
    },
  };
}
