import type { LineRange } from "../../../../../plugins/spot/contract/thread";

export const LINES_AROUND = 3;
const MOST_CHARS_OF_A_LINE = 500;
const WEIGHT_OF_PICKED_LINE = LINES_AROUND + 1;

export function cut(line: string): string {
  return line.length > MOST_CHARS_OF_A_LINE ? `${line.slice(0, MOST_CHARS_OF_A_LINE)}…` : line;
}

export function withSeen(range: LineRange, sourceLines: string[]): LineRange {
  if (range.side === "old") return range;
  const isNear = (line: number) =>
    [range.start, range.end].some((edge) => Math.abs(line - edge) <= LINES_AROUND);
  const seen = sourceLines.flatMap((line, index) =>
    isNear(index + 1) ? [`${index + 1}\t${cut(line)}`] : [],
  );
  return { ...range, seen: seen.join("\n") };
}

function shiftNow(range: LineRange, seen: string, sourceLines: string[]): number {
  const weightByShift = new Map<number, number>();
  for (const numbered of seen.split("\n")) {
    const tab = numbered.indexOf("\t");
    const text = numbered.slice(tab + 1);
    if (text.trim() === "") continue;
    const lineFrom1 = Number(numbered.slice(0, tab));
    const isPicked = lineFrom1 >= range.start && lineFrom1 <= range.end;
    const weight = isPicked ? WEIGHT_OF_PICKED_LINE : 1;
    sourceLines.forEach((line, index) => {
      if (cut(line) !== text) return;
      const shift = index + 1 - lineFrom1;
      weightByShift.set(shift, (weightByShift.get(shift) ?? 0) + weight);
    });
  }
  const [likeliest] = [...weightByShift].sort(
    ([one, weight], [other, otherWeight]) =>
      otherWeight - weight || Math.abs(one) - Math.abs(other),
  );
  return likeliest?.[0] ?? 0;
}

export function rangeNow(
  range: LineRange | undefined,
  sourceLines: string[],
): LineRange | undefined {
  if (range?.seen === undefined) return range;
  const shift = shiftNow(range, range.seen, sourceLines);
  const moved = (lineFrom1: number) => Math.max(1, lineFrom1 + shift);
  return { ...range, start: moved(range.start), end: moved(range.end) };
}
