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
