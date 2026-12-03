// Which lines a pick of a line selects, in the source view and in a rendered code block alike: the
// line alone, or, with Shift held, the lines from the one picked before to this one.
import type { LineRange } from "../../state/feedback";

/**
 * Gives the function that tells the lines that a pick of `line`, counted from 1, selects: `line`
 * alone, where `extending` is false; or, where it's true, as with Shift held, the lines from the
 * line picked before to `line`, or from `first` where none was picked before. Each function given
 * keeps the line picked before of its own.
 */
export function linePicker(): (line: number, extending: boolean, first: number) => LineRange {
  // The line that a pick with Shift extends the selection from.
  let anchor: number | undefined;
  return (line, extending, first) => {
    const from = extending ? (anchor ?? first) : line;
    anchor = from;
    return { start: Math.min(from, line), end: Math.max(from, line) };
  };
}
