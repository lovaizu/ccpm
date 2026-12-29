import "../../browser";
import { expect, test } from "bun:test";
import { partsOf, placesOf } from "../../../../../src/features/kinds/json/document";
import { valueOf } from "../../../../../src/features/kinds/json/parse";
import {
  elementLineFrom1Of,
  elementsOf,
  leavesShownIn,
  markedOf,
} from "../../../../../src/features/sheet/element";

const TEXT = [
  "# Title",
  "",
  "Text",
  "more",
  "",
  "```ts",
  "a",
  "b",
  "```",
  "",
  "```mermaid",
  "graph",
  "```",
  "",
  "<!-- c -->",
].join("\n");

test("Given Markdown of a heading, a paragraph, a code block, a diagram and a comment, when its rendered elements are listed, then each block that shows, each line of the code apart, the fences with its first and last", () => {
  expect(elementsOf(TEXT)).toEqual([
    { lines: { start: 1, end: 1 }, atFrom1: 1 },
    { lines: { start: 3, end: 4 }, atFrom1: 3 },
    { lines: { start: 6, end: 7 }, atFrom1: 7 },
    { lines: { start: 8, end: 9 }, atFrom1: 8 },
    { lines: { start: 11, end: 13 }, atFrom1: 11 },
  ]);
});

test("Given Markdown of a heading, a paragraph, a code block, a diagram and a comment, when its leaf blocks that show are listed, then each block but the comment, by its lines, in order", () => {
  expect(
    leavesShownIn(TEXT).map((leaf) => [
      leaf.type,
      leaf.position?.start.line,
      leaf.position?.end.line,
    ]),
  ).toEqual([
    ["heading", 1, 1],
    ["paragraph", 3, 4],
    ["code", 6, 9],
    ["code", 11, 13],
  ]);
});

test("Given an empty fenced code block, when its rendered elements are listed, then its one line holds both fences", () => {
  expect(elementsOf("```\n```")).toEqual([{ lines: { start: 1, end: 2 }, atFrom1: 2 }]);
});

test("Given an empty text, when its rendered elements are listed, then there are none", () => {
  expect(elementsOf("")).toEqual([]);
});

const elements = elementsOf(TEXT);

test("Given a thread on the whole file, when the element it lies beside is asked, then it's the file's header", () => {
  expect(elementLineFrom1Of(undefined, 15, elements)).toBe(0);
});

test("Given a thread on lines in the source view, when the element it lies beside is asked, then it's its last line, or the file's last where the file grew shorter", () => {
  expect([
    elementLineFrom1Of({ start: 2, end: 4 }, 15, undefined),
    elementLineFrom1Of({ start: 2, end: 20 }, 15, undefined),
  ]).toEqual([4, 15]);
});

test("Given threads in the rendered view, when the elements they lie beside are asked, then the element that holds the line, the one before a blank line, and the first for a line above all", () => {
  expect([
    elementLineFrom1Of({ start: 4, end: 4 }, 15, elements),
    elementLineFrom1Of({ start: 5, end: 5 }, 15, elements),
    elementLineFrom1Of({ start: 8, end: 8 }, 15, elements),
    elementLineFrom1Of({ start: 1, end: 1 }, 15, [{ lines: { start: 3, end: 3 }, atFrom1: 3 }]),
  ]).toEqual([3, 3, 8, 3]);
});

test("Given a thread on a cell whose row is drawn, when the element it lies beside is asked, then it's that row", () => {
  const cell = { column: 1, header: "Tool", text: "sort" };
  expect(elementLineFrom1Of({ start: 4, end: 4, cell }, 4, elementsOf(TABLE))).toBe(4);
});

test("Given a thread on a cell whose table gave way to a paragraph, when the element it lies beside is asked, then it's the one that holds its line now", () => {
  const cell = { column: 1, header: "Tool", text: "sort" };
  expect(elementLineFrom1Of({ start: 4, end: 4, cell }, 15, elements)).toBe(3);
});

test("Given a rendered file that holds no element, when the element of a thread on lines is asked, then it's the header", () => {
  expect(elementLineFrom1Of({ start: 1, end: 1 }, 1, [])).toBe(0);
});

test("Given a thread open beside its element, when the lines the file marks are asked, then from its first line, or the element where it lies above, to the element", () => {
  expect([markedOf({ start: 6, end: 6 }, 7), markedOf(undefined, 0)]).toEqual([
    { start: 6, end: 7 },
    undefined,
  ]);
});

test("Given a thread open on a cell, when the lines the file marks are asked, then the cell is kept beside its row, and dropped beside another element, where no other cell is its own", () => {
  const cell = { column: 1, header: "", text: "" };
  expect([
    markedOf({ start: 4, end: 4, cell }, 4),
    markedOf({ start: 4, end: 4, cell }, 3),
  ]).toEqual([
    { start: 4, end: 4, cell },
    { start: 3, end: 3 },
  ]);
});

test("Given Markdown with a footnote, when its rendered elements are listed, then the paragraph and the footnotes' own paragraph each show", () => {
  expect(elementsOf("One[^1].\n\n[^1]: Note.\n")).toEqual([
    { lines: { start: 1, end: 1 }, atFrom1: 1 },
    { lines: { start: 3, end: 3 }, atFrom1: 3 },
  ]);
});

test("Given a thread on a part of a JSON file whose lines hold other parts, when the element it lies beside is asked, then it's the part's first line, not the last part within it", () => {
  const parts = [
    { lines: { start: 2, end: 6 }, atFrom1: 2 },
    { lines: { start: 3, end: 3 }, atFrom1: 3 },
    { lines: { start: 5, end: 5 }, atFrom1: 5 },
  ];
  expect(elementLineFrom1Of({ start: 2, end: 6, jsonPath: "server" }, 7, parts)).toBe(2);
});

test("Given a thread on a pair of a JSON file that shows before the nested object it follows, when the element it lies beside is asked, then it's the pair's line", async () => {
  const value = await valueOf(
    ["{", '  "scripts": {', '    "build": "vite"', "  },", '  "license": "MIT"', "}"].join("\n"),
  );
  if (value === undefined) throw new Error("the case's JSON isn't strict JSON");
  const places = placesOf(partsOf(value));
  expect(elementLineFrom1Of({ start: 5, end: 5, jsonPath: "license" }, 6, places)).toBe(5);
});

const TABLE = ["| Tool | Use |", "| ---- | --- |", "| tidy | Trims |", "| sort | Orders |"].join(
  "\n",
);

test("Given a table, when its rendered elements are listed, then each row apart, the header's with the line under it", () => {
  expect(elementsOf(TABLE)).toEqual([
    { lines: { start: 1, end: 2 }, atFrom1: 1 },
    { lines: { start: 3, end: 3 }, atFrom1: 3 },
    { lines: { start: 4, end: 4 }, atFrom1: 4 },
  ]);
});

test("Given a table of a header alone, when its rendered elements are listed, then its one row holds the line under it", () => {
  expect(elementsOf("| Tool |\n| ---- |")).toEqual([{ lines: { start: 1, end: 2 }, atFrom1: 1 }]);
});

test("Given a thread on lines of a table, when the element it lies beside is asked, then it's its last line's row, not the table's top", () => {
  expect([
    elementLineFrom1Of({ start: 3, end: 3 }, 4, elementsOf(TABLE)),
    elementLineFrom1Of({ start: 1, end: 4 }, 4, elementsOf(TABLE)),
  ]).toEqual([3, 4]);
});
