import { expect, test } from "bun:test";
import { beyondOf } from "../../../../../src/features/feedback/edges";

type Held = { unseen: boolean };
const hasUnseen = (thread: Held) => thread.unseen;
const group = (topPx: number, threads: number, unseen = 0) => ({
  topPx,
  threads: Array.from({ length: threads }, (_, index): Held => ({ unseen: index < unseen })),
});

test("Given groups above, within and below the view, when the threads out of view are counted, then each way counts its threads with the group nearest the view", () => {
  const groups = [group(0, 1), group(50, 2), group(200, 1), group(500, 3), group(900, 1)];
  expect(beyondOf(groups, { topPx: 100, bottomPx: 400 }, hasUnseen)).toEqual({
    above: { count: 3, nearest: groups[1], unseen: false },
    below: { count: 4, nearest: groups[3], unseen: false },
  });
});

test("Given every group within the view, when the threads out of view are counted, then none lies either way", () => {
  expect(
    beyondOf([group(100, 1), group(400, 1)], { topPx: 100, bottomPx: 400 }, hasUnseen),
  ).toEqual({
    above: { count: 0, nearest: undefined, unseen: false },
    below: { count: 0, nearest: undefined, unseen: false },
  });
});

test("Given an unseen answer in a thread above the view, past the group nearest it, when the threads out of view are counted, then the way above holds an unseen answer and the way below none", () => {
  const groups = [group(0, 2, 1), group(50, 1), group(500, 1)];
  expect(beyondOf(groups, { topPx: 100, bottomPx: 400 }, hasUnseen)).toEqual({
    above: { count: 3, nearest: groups[1], unseen: true },
    below: { count: 1, nearest: groups[2], unseen: false },
  });
});

test("Given an unseen answer in a thread below the view, when the threads out of view are counted, then the way below holds an unseen answer and the way above none", () => {
  const groups = [group(0, 1), group(500, 1, 1)];
  expect(beyondOf(groups, { topPx: 100, bottomPx: 400 }, hasUnseen)).toEqual({
    above: { count: 1, nearest: groups[0], unseen: false },
    below: { count: 1, nearest: groups[1], unseen: true },
  });
});

test("Given an unseen answer only in a thread within the view, when the threads out of view are counted, then neither way holds one", () => {
  const groups = [group(0, 1), group(200, 1, 1), group(500, 1)];
  expect(beyondOf(groups, { topPx: 100, bottomPx: 400 }, hasUnseen)).toEqual({
    above: { count: 1, nearest: groups[0], unseen: false },
    below: { count: 1, nearest: groups[2], unseen: false },
  });
});
