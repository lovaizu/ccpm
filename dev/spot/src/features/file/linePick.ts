// Which lines a pick of a line selects, in the source view and in a rendered code block alike: the
// line alone, or, with Shift held, the lines from the one picked before to this one.
import type { LineRange } from "../../state/feedback";

export function linePicker(): (line: number, extending: boolean, first: number) => LineRange {
  let anchor: number | undefined;
  return (line, extending, first) => {
    const from = extending ? (anchor ?? first) : line;
    anchor = from;
    return { start: Math.min(from, line), end: Math.max(from, line) };
  };
}
