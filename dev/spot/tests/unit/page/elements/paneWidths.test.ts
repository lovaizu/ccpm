import { expect, test } from "bun:test";
import { laneBesideHiddenFilesPx, widthsToGive } from "../../../../src/elements/paneWidths";

test("Given no width picked for the pane, when the panes take the picked widths, then no pane is resized", () => {
  expect(widthsToGive({ lane: undefined }, new Map())).toEqual([]);
});

test("Given a width picked for a pane whose width isn't known yet, when the panes take the picked widths, then the pane takes it", () => {
  expect(widthsToGive({ lane: 504 }, new Map())).toEqual([["lane", 504]]);
});

test("Given a width picked for a pane that already has it, as once the user ends a drag, when the panes take the picked widths, then no pane is resized", () => {
  expect(widthsToGive({ lane: 504 }, new Map([["lane", 504]]))).toEqual([]);
});

test("Given a width picked for a pane that has another, when the panes take the picked widths, then the pane takes the picked one", () => {
  expect(widthsToGive({ lane: 560 }, new Map([["lane", 504]]))).toEqual([["lane", 560]]);
});

test("Given widths picked for two panes, one of which already has its width, when the panes take the picked widths, then only the other takes its width", () => {
  expect(
    widthsToGive(
      { files: 356, lane: 560 },
      new Map([
        ["files", 356],
        ["lane", 504],
      ]),
    ),
  ).toEqual([["lane", 560]]);
});

test.each([
  ["no width picked for the file tree", undefined, 358],
  ["a width picked for the file tree", 480, 280],
])(
  "Given %s, when the lane opens beside the hidden tree, then it's as wide as beside the shown one",
  (_name, filesPx, lanePx) => {
    expect(laneBesideHiddenFilesPx({ pagePx: 1280, remPx: 16, filesPx })).toBe(lanePx);
  },
);
