import { parse, type DefaultTreeAdapterMap } from "parse5";
import { splitLines } from "../../../../../../plugins/spot/contract/reads";
import type { LineRange } from "../../../../../../plugins/spot/contract/thread";

export type Part = { kind: "lines"; range: LineRange } | { kind: "changed" } | { kind: "outside" };

type Element = Extract<DefaultTreeAdapterMap["childNode"], { tagName: string }>;

export function readHtml(source: string): DefaultTreeAdapterMap["document"] {
  return parse(source, { sourceCodeLocationInfo: true });
}

export function markOf(element: Element): string | undefined {
  const tag = element.sourceCodeLocation?.startTag;
  return tag && `${tag.startLine}:${tag.startCol}`;
}

export function contentOf(element: Element): DefaultTreeAdapterMap["parentNode"] {
  return "content" in element ? element.content : element;
}

function linesByStartTag(
  node: DefaultTreeAdapterMap["parentNode"],
  lines: Map<string, LineRange>,
): Map<string, LineRange> {
  for (const child of node.childNodes) {
    if (!("tagName" in child)) continue;
    const place = child.sourceCodeLocation;
    const mark = markOf(child);
    if (place && mark !== undefined) {
      const end = place.endCol === 1 ? place.endLine - 1 : place.endLine;
      lines.set(mark, { start: place.startLine, end });
    }
    linesByStartTag(contentOf(child), lines);
  }
  return lines;
}

function holdsLines(shown: string, lines: readonly string[]): boolean {
  const split = splitLines(shown);
  return split.length === lines.length && split.every((line, index) => line === lines[index]);
}

export function partOf(lines: readonly string[], shown: string, marks: readonly string[]): Part {
  if (!holdsLines(shown, lines)) return { kind: "changed" };
  const ranges = linesByStartTag(readHtml(shown), new Map());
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
