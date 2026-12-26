// Which lines a pick of a line selects, in the source view and in a rendered code block alike: the
// line alone, or, with Shift held, the lines from the one picked before to this one.
import type { LineRange } from "../../../../../plugins/spot/contract/thread";

export function linePicker(): (
  lineFrom1: number,
  extending: boolean,
  firstFrom1: number,
) => LineRange {
  let anchor: number | undefined;
  return (lineFrom1, extending, firstFrom1) => {
    const from = extending ? (anchor ?? firstFrom1) : lineFrom1;
    anchor = from;
    return { start: Math.min(from, lineFrom1), end: Math.max(from, lineFrom1) };
  };
}
