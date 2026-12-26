// What the layout case holds a screen to, on boxes of a screen that holds, broken in each way that a
// rule must catch.
import { expect, test } from "bun:test";
import { layoutFaultsOf, MIN_TEXT_PX, type Box, type Measured } from "../../e2e/layout";

function box(left: number, top: number, right: number, bottom: number): Box {
  return { left, top, right, bottom };
}

function screen(changed: Partial<Measured> = {}): Measured {
  return {
    parts: [
      { name: "the header", box: box(0, 0, 1280, 48) },
      { name: "the file list", box: box(0, 49, 256, 720) },
      { name: "the file", box: box(257, 49, 900, 720) },
      { name: "the lane", box: box(901, 49, 1280, 720) },
    ],
    sideScrollPx: 0,
    headers: [
      {
        name: "the header",
        box: box(0, 0, 1280, 48),
        items: [
          { name: '"spot"', box: box(16, 12, 60, 36) },
          { name: '"Local"', box: box(72, 12, 120, 36) },
        ],
      },
    ],
    lane: box(901, 49, 1280, 720),
    cards: [
      { name: "the first card", box: box(913, 100, 1248, 200) },
      { name: "the second card", box: box(913, 210, 1248, 900) },
    ],
    textWidthPx: 500,
    missing: [],
    ...changed,
  };
}

test("Given a screen whose boxes stay apart and inside, when it's held to the layout, then it has no fault", () => {
  expect(layoutFaultsOf(screen(), MIN_TEXT_PX)).toEqual([]);
});

test("Given a lane that reaches over the file, when the screen is held to the layout, then both parts are named", () => {
  const parts = [
    ...screen().parts.slice(0, -1),
    { name: "the lane", box: box(890, 49, 1280, 720) },
  ];
  expect(layoutFaultsOf(screen({ parts }))).toEqual(["the file overlaps the lane"]);
});

test("Given a page that scrolls to the side, when it's held to the layout, then the scroll is named", () => {
  expect(layoutFaultsOf(screen({ sideScrollPx: 30 }))).toEqual([
    "the page scrolls 30 pixels to the side",
  ]);
});

test("Given two buttons of a header that overlap, when the screen is held to the layout, then both are named", () => {
  const headers = [
    {
      name: "the header",
      box: box(0, 0, 1280, 48),
      items: [
        { name: '"spot"', box: box(16, 12, 80, 36) },
        { name: '"Local"', box: box(72, 12, 120, 36) },
      ],
    },
  ];
  expect(layoutFaultsOf(screen({ headers }))).toEqual(['"spot" overlaps "Local" in the header']);
});

test("Given a button past its header's edge, when the screen is held to the layout, then it's named", () => {
  const headers = [
    {
      name: "the file's header",
      box: box(257, 49, 600, 89),
      items: [{ name: '"Close file"', box: box(580, 57, 612, 81) }],
    },
  ];
  expect(layoutFaultsOf(screen({ headers }))).toEqual([
    '"Close file" runs out of the file\'s header',
  ]);
});

test("Given a screen without a header that it must show, when it's held to the layout, then its lack is named", () => {
  expect(layoutFaultsOf(screen({ missing: ["the file's header"] }))).toEqual([
    "the file's header isn't there",
  ]);
});

test("Given a card past the lane's side, when the screen is held to the layout, then it's named", () => {
  const cards = [{ name: "the card", box: box(913, 100, 1300, 200) }];
  expect(layoutFaultsOf(screen({ cards }))).toEqual(["the card runs out of the lane"]);
});

test("Given two cards that overlap, when the screen is held to the layout, then both are named", () => {
  const cards = [
    { name: "the first card", box: box(913, 100, 1248, 220) },
    { name: "the second card", box: box(913, 210, 1248, 300) },
  ];
  expect(layoutFaultsOf(screen({ cards }))).toEqual(["the first card overlaps the second card"]);
});

test("Given a rendered file's text one pixel short of its width, when the screen is held to it, then the width is named", () => {
  expect(layoutFaultsOf(screen({ textWidthPx: MIN_TEXT_PX - 1 }), MIN_TEXT_PX)).toEqual([
    "the file's text has 319 pixels, less than 320",
  ]);
});

test("Given a rendered file's text at its width, when the screen is held to it, then it has no fault", () => {
  expect(layoutFaultsOf(screen({ textWidthPx: MIN_TEXT_PX }), MIN_TEXT_PX)).toEqual([]);
});
