import { expect, test } from "bun:test";
import { CARD_GAP_PX, laidAt, shiftToShow, stack } from "../../../../src/elements/stack";

const heights: Record<string, number> = { a: 50, b: 30, c: 40 };
const height = (key: string) => heights[key] ?? 0;

test("Given no card, when the lane is laid out, then nothing is placed and it ends at 0", () => {
  expect(stack([], height, undefined)).toEqual({ topsPx: new Map(), bottomPx: 0 });
});

test("Given cards with room between them, when the lane is laid out, then each starts beside what it's about", () => {
  expect(
    stack(
      [
        { key: "a", topPx: 0 },
        { key: "b", topPx: 100 },
      ],
      height,
      undefined,
    ),
  ).toEqual({
    topsPx: new Map([
      ["a", 0],
      ["b", 100],
    ]),
    bottomPx: 130,
  });
});

test("Given cards that would overlap and one above the lane's top, when the lane is laid out, then none starts above the top and each starts the gap below the one before", () => {
  expect(
    stack(
      [
        { key: "a", topPx: -20 },
        { key: "b", topPx: 10 },
      ],
      height,
      undefined,
    ),
  ).toEqual({
    topsPx: new Map([
      ["a", 0],
      ["b", 50 + CARD_GAP_PX],
    ]),
    bottomPx: 50 + CARD_GAP_PX + 30,
  });
});

test("Given the anchored card below one that would push it down, when the lane is laid out, then the card above moves up so the anchored one stays beside what it's about", () => {
  expect(
    stack(
      [
        { key: "a", topPx: 100 },
        { key: "b", topPx: 120 },
      ],
      height,
      "b",
    ),
  ).toEqual({
    topsPx: new Map([
      ["a", 120 - CARD_GAP_PX - 50],
      ["b", 120],
    ]),
    bottomPx: 150,
  });
});

test("Given the anchored card too near the top for the one above to move up, when the lane is laid out, then the one above stays at the top and pushes it down", () => {
  expect(
    stack(
      [
        { key: "a", topPx: 0 },
        { key: "c", topPx: 10 },
      ],
      height,
      "c",
    ),
  ).toEqual({
    topsPx: new Map([
      ["a", 0],
      ["c", 50 + CARD_GAP_PX],
    ]),
    bottomPx: 50 + CARD_GAP_PX + 40,
  });
});

const SHOWN = { topPx: 1000, bottomPx: 1600 };

test.each([
  { given: "whole beside its element", topPx: 1200, heightPx: 300, atPx: 1200 },
  {
    given: "past the bottom of what shows",
    topPx: 1500,
    heightPx: 300,
    atPx: 1600 - CARD_GAP_PX - 300,
  },
  { given: "above what shows", topPx: 40, heightPx: 300, atPx: 1000 + CARD_GAP_PX },
  { given: "below all that shows", topPx: 5000, heightPx: 300, atPx: 1600 - CARD_GAP_PX - 300 },
  { given: "taller than what shows", topPx: 1200, heightPx: 900, atPx: 1000 + CARD_GAP_PX },
])(
  "Given a card $given, when it's brought into what shows, then it lies at $atPx",
  ({ topPx, heightPx, atPx }) => {
    expect(topPx + shiftToShow(topPx, heightPx, SHOWN)).toBe(atPx);
  },
);

const TWO = [
  { key: "a", topPx: 100 },
  { key: "b", topPx: 400 },
];

test("Given no card laid off its element, when the cards are ordered, then each stays where it was", () => {
  expect(laidAt(TWO, undefined)).toEqual(TWO);
});

test("Given a card laid above the one before it, when the cards are ordered, then it comes first, where it's laid", () => {
  expect(laidAt(TWO, { key: "b", shiftPx: -350 })).toEqual([
    { key: "b", topPx: 50 },
    { key: "a", topPx: 100 },
  ]);
});

test("Given the anchored card laid far above its element, when the lane is laid out, then the card that it passes isn't pushed below its element", () => {
  expect(stack(TWO, height, "b", { key: "b", shiftPx: -350 }).topsPx).toEqual(
    new Map([
      ["b", 50],
      ["a", 100],
    ]),
  );
});
