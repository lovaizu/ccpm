// Which source lines a part picked, or text selected, in an HTML file shown as it looks stands for,
// as parse5, the parser of the HTML standard, reads the file.
import { parse, type DefaultTreeAdapterMap } from "parse5";
import type { LineRange } from "../../state/feedback";

/**
 * What a picked part stands for: `lines`, its `range` of source lines; `changed`, none, as the file
 * changed after the frame showed it, so that its marks may name other elements now; or `outside`,
 * none, as no element that the source writes holds the part.
 */
export type Part = { kind: "lines"; range: LineRange } | { kind: "changed" } | { kind: "outside" };

// The lines of each element that the source writes under `node`, the content of a template among
// them, by where its start tag starts, as `<line>:<column>`, the form of spot's server/marks.ts's
// MARK.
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

// Whether `shown`, a file's source, holds the lines `lines`, each without its line ending, split as
// spot's scripts/file.ts splits the file for the page.
function holdsLines(shown: string, lines: readonly string[]): boolean {
  const split = shown.split(/\r?\n/);
  // The line ending of the last line starts no line of its own.
  if (split.at(-1) === "") split.pop();
  return split.length === lines.length && split.every((line, index) => line === lines[index]);
}

/**
 * Gives what a part picked in an HTML file stands for, by `lines`, the file's lines as the page has
 * them, each without its line ending; `shown`, the source of the file that the frame shows; and
 * `marks`, where the part and each element that holds it start in `shown`, nearest first, each as
 * `<line>:<column>`: the lines, counted from 1, of the first mark that starts an element of
 * `shown`; `changed` where `shown` holds other lines than `lines`; or `outside` where no mark
 * starts an element, none among them.
 */
export function partOf(lines: readonly string[], shown: string, marks: readonly string[]): Part {
  if (!holdsLines(shown, lines)) return { kind: "changed" };
  const ranges = linesOfElements(parse(shown, { sourceCodeLocationInfo: true }), new Map());
  for (const mark of marks) {
    const range = ranges.get(mark);
    if (range) return { kind: "lines", range };
  }
  return { kind: "outside" };
}

/**
 * Gives what a mouse selection of text in an HTML file stands for, by `lines` and `shown` as
 * partOf() takes them, and `first` and `last`, the marks of the elements that hold the first and the
 * last text that it selected, each nearest first: the lines from the first to the last that the
 * element of either spans, as partOf() finds each element, or those of the one alone where no mark
 * of the other starts an element; `changed` where `shown` holds other lines than `lines`; or
 * `outside` where no mark of either starts an element.
 */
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
