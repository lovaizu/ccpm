// Which lines of the file a comment carries as the user saw them, so that its work finds the part they
// mean once an earlier comment's fix has moved it, and the page marks that part where it now lies.
import type { LineRange } from "../../state/feedback";

const LINES_AROUND = 3;
// A minified file may hold a megabyte on one line, which would go into the prompt whole.
const CHARS_OF_LINE = 500;
// More than the lines on one side of the pick, so that the mark follows a pick with a line added right
// above it, and fewer than those on both sides, so that it stays where the comment's own work rewrote
// the pick and its old words lie elsewhere too.
const WEIGHT_OF_PICKED_LINE = LINES_AROUND + 1;

function cut(line: string): string {
  return line.length > CHARS_OF_LINE ? `${line.slice(0, CHARS_OF_LINE)}…` : line;
}

/** No fix moves the lines of a diff's old side, as they count in the version it starts from. */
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
    // A blank line lies anywhere, so it tells nothing of where the part went.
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

/**
 * By the lines around the pick too, so that the mark holds where the comment's own work rewrote the
 * picked lines.
 */
export function rangeNow(
  range: LineRange | undefined,
  sourceLines: string[],
): LineRange | undefined {
  if (range?.seen === undefined) return range;
  const shift = shiftNow(range, range.seen, sourceLines);
  // A fix may leave fewer lines before the part than the shift takes away.
  const moved = (lineFrom1: number) => Math.max(1, lineFrom1 + shift);
  return { ...range, start: moved(range.start), end: moved(range.end) };
}
