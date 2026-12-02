import { expect, test } from "bun:test";
import { CARD_GAP, stack } from "../../../../src/elements/stack";

const heights: Record<string, number> = { a: 50, b: 30, c: 40 };
const height = (key: string) => heights[key] ?? 0;

test("Given no card, when the lane is laid out, then nothing is placed and it ends at 0", () => {
  expect(stack([], height, undefined)).toEqual({ tops: new Map(), bottom: 0 });
});

test("Given cards with room between them, when the lane is laid out, then each starts beside what it's about", () => {
  expect(
    stack(
      [
        { key: "a", top: 0 },
        { key: "b", top: 100 },
      ],
      height,
      undefined,
    ),
  ).toEqual({
    tops: new Map([
      ["a", 0],
      ["b", 100],
    ]),
    bottom: 130,
  });
});

test("Given cards that would overlap and one above the lane's top, when the lane is laid out, then none starts above the top and each starts the gap below the one before", () => {
  expect(
    stack(
      [
        { key: "a", top: -20 },
        { key: "b", top: 10 },
      ],
      height,
      undefined,
    ),
  ).toEqual({
    tops: new Map([
      ["a", 0],
      ["b", 50 + CARD_GAP],
    ]),
    bottom: 50 + CARD_GAP + 30,
  });
});

test("Given the anchored card below one that would push it down, when the lane is laid out, then the card above moves up so the anchored one stays beside what it's about", () => {
  expect(
    stack(
      [
        { key: "a", top: 100 },
        { key: "b", top: 120 },
      ],
      height,
      "b",
    ),
  ).toEqual({
    tops: new Map([
      ["a", 120 - CARD_GAP - 50],
      ["b", 120],
    ]),
    bottom: 150,
  });
});

test("Given the anchored card too near the top for the one above to move up, when the lane is laid out, then the one above stays at the top and pushes it down", () => {
  expect(
    stack(
      [
        { key: "a", top: 0 },
        { key: "c", top: 10 },
      ],
      height,
      "c",
    ),
  ).toEqual({
    tops: new Map([
      ["a", 0],
      ["c", 50 + CARD_GAP],
    ]),
    bottom: 50 + CARD_GAP + 40,
  });
});
