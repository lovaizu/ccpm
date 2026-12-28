import { parse, type DefaultTreeAdapterMap } from "parse5";
import { splitLines } from "../../../../../../plugins/spot/contract/reads";
import type { LineRange } from "../../../../../../plugins/spot/contract/thread";

export type Part = { kind: "lines"; range: LineRange } | { kind: "changed" } | { kind: "outside" };

function linesByStartTag(
  node: DefaultTreeAdapterMap["parentNode"],
  lines: Map<string, LineRange>,
): Map<string, LineRange> {
  for (const child of node.childNodes) {
    if (!("tagName" in child)) continue;
    const place = child.sourceCodeLocation;
    if (place?.startTag) {
      const tag = place.startTag;
      const end = place.endCol === 1 ? place.endLine - 1 : place.endLine;
      lines.set(`${tag.startLine}:${tag.startCol}`, { start: place.startLine, end });
    }
    linesByStartTag("content" in child ? child.content : child, lines);
  }
  return lines;
}

function holdsLines(shown: string, lines: readonly string[]): boolean {
  const split = splitLines(shown);
  return split.length === lines.length && split.every((line, index) => line === lines[index]);
}

export function partOf(lines: readonly string[], shown: string, marks: readonly string[]): Part {
  if (!holdsLines(shown, lines)) return { kind: "changed" };
  const ranges = linesByStartTag(parse(shown, { sourceCodeLocationInfo: true }), new Map());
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
