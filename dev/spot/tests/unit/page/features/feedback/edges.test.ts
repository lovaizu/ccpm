import { expect, test } from "bun:test";
import { beyondOf } from "../../../../../src/features/feedback/edges";

const group = (top: number, threads: number) => ({ top, threads: Array.from({ length: threads }) });

test("Given groups above, within and below the view, when the threads out of view are counted, then each way counts its threads with the group nearest the view", () => {
  const groups = [group(0, 1), group(50, 2), group(200, 1), group(500, 3), group(900, 1)];
  expect(beyondOf(groups, { top: 100, bottom: 400 })).toEqual({
    above: { count: 3, nearest: groups[1] },
    below: { count: 4, nearest: groups[3] },
  });
});

test("Given every group within the view, when the threads out of view are counted, then none lies either way", () => {
  expect(beyondOf([group(100, 1), group(400, 1)], { top: 100, bottom: 400 })).toEqual({
    above: { count: 0, nearest: undefined },
    below: { count: 0, nearest: undefined },
  });
});
