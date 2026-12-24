// Which lines of the file a comment carries as the user saw them, so that its work finds the part they
// mean once an earlier comment's fix has moved it.
import type { LineRange } from "../../state/feedback";

const LINES_AROUND = 3;
// A minified file may hold a megabyte on one line, which would go into the prompt whole.
const CHARS_OF_LINE = 500;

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
