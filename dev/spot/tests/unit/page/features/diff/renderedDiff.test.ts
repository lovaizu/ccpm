import "../../browser";
import { expect, test } from "bun:test";
import {
  elementOnDiff,
  markedOnDiff,
  renderedDiffOf,
  sidesOfDiff,
} from "../../../../../src/features/diff/renderedDiff";

// tidy's README before and after the pull request that installs it with pipx, and its diff, as git
// writes it: the paragraph of line 7 and the code of line 10 changed.
const OLD = [
  "# tidy",
  "",
  "tidy trims spaces.",
  "",
  "## Installation",
  "",
  "Install tidy with pip:",
  "",
  "```console",
  "pip install tidy",
  "```",
  "",
  "## Usage",
  "",
].join("\n");
const NEW = OLD.replace("with pip:", "with pipx:").replace("pip install", "pipx install");
const DIFF = [
  "--- a/README.md",
  "+++ b/README.md",
  "@@ -4,10 +4,10 @@",
  " ",
  " ## Installation",
  " ",
  "-Install tidy with pip:",
  "+Install tidy with pipx:",
  " ",
  " ```console",
  "-pip install tidy",
  "+pipx install tidy",
  " ```",
  " ",
  " ## Usage",
  "",
].join("\n");

// `text` after `count` blank lines, so that its first line is the line after them.
const after = (count: number, text: string) => "\n".repeat(count) + text;

test("Given a README whose paragraph and code changed, when its rendered diff is laid out, then each removed block shows before the new block that takes its place, by its lines of the old side", () => {
  const shown = renderedDiffOf(DIFF, { old: OLD, new: NEW });
  expect([shown.removedAt(7), shown.removedAt(9), shown.removedAt(5)]).toEqual([
    [after(6, "Install tidy with pip:")],
    [after(8, "```console\npip install tidy\n```")],
    [],
  ]);
});

test("Given a README whose paragraph and code changed, when its rendered diff is laid out, then nothing shows after its last block", () => {
  expect(renderedDiffOf(DIFF, { old: OLD, new: NEW }).removedAt(undefined)).toEqual([]);
});

test("Given a README whose paragraph and code changed, when its blocks are asked whether they're added, then each that holds an added line is, and each other isn't", () => {
  const { isAdded } = renderedDiffOf(DIFF, { old: OLD, new: NEW });
  expect([
    isAdded({ start: 7, end: 7 }),
    isAdded({ start: 9, end: 11 }),
    isAdded({ start: 5, end: 5 }),
  ]).toEqual([true, true, false]);
});

test("Given a README whose paragraph and code changed, when its rendered diff's elements are listed, then each removed one comes before the new one that takes its place, each with its side, in order down the page", () => {
  expect(renderedDiffOf(DIFF, { old: OLD, new: NEW }).elements).toEqual([
    { side: "new", lines: { start: 1, end: 1 }, at: 1 },
    { side: "new", lines: { start: 3, end: 3 }, at: 3 },
    { side: "new", lines: { start: 5, end: 5 }, at: 5 },
    { side: "old", lines: { start: 7, end: 7 }, at: 7 },
    { side: "new", lines: { start: 7, end: 7 }, at: 7 },
    { side: "old", lines: { start: 9, end: 11 }, at: 10 },
    { side: "new", lines: { start: 9, end: 11 }, at: 10 },
    { side: "new", lines: { start: 13, end: 13 }, at: 13 },
  ]);
});

test("Given two removed paragraphs in a row before the same block, when the rendered diff is laid out, then they show as one text, the blank line between them kept", () => {
  const diff = "@@ -1,5 +1 @@\n-a\n-\n-b\n-\n c\n";
  expect(renderedDiffOf(diff, { old: "a\n\nb\n\nc\n", new: "c\n" }).removedAt(1)).toEqual([
    "a\n\nb",
  ]);
});

test("Given a removed paragraph between two unchanged ones, when the rendered diff is laid out, then the paragraphs on each side of it break it from the removed ones before and after", () => {
  const diff = "@@ -1,5 +1 @@\n-a\n-\n b\n-\n-c\n";
  const shown = renderedDiffOf(diff, { old: "a\n\nb\n\nc\n", new: "b\n" });
  expect([shown.removedAt(1), shown.removedAt(undefined)]).toEqual([["a"], [after(4, "c")]]);
});

test("Given a removed paragraph after the last block of the new side, when the rendered diff is laid out, then it shows after the last block, and its element comes last", () => {
  const shown = renderedDiffOf("@@ -1,3 +1 @@\n a\n-\n-b\n", { old: "a\n\nb\n", new: "a\n" });
  expect([shown.removedAt(undefined), shown.elements]).toEqual([
    [after(2, "b")],
    [
      { side: "new", lines: { start: 1, end: 1 }, at: 1 },
      { side: "old", lines: { start: 3, end: 3 }, at: 3 },
    ],
  ]);
});

test("Given a removed item of a list nested deep enough to read alone as code, when the rendered diff is laid out, then its text loses the indent that its lines share", () => {
  const shown = renderedDiffOf("@@ -1,2 +1 @@\n - a\n-    - b\n", {
    old: "- a\n    - b\n",
    new: "- a\n",
  });
  expect(shown.removedAt(undefined)).toEqual([after(1, "- b")]);
});

test("Given an item removed from between two items of a list, when the rendered diff is laid out, then it shows before the item that follows it, not inside it before its paragraph", () => {
  const shown = renderedDiffOf("@@ -1,3 +1,2 @@\n - a\n-- b\n - c\n", {
    old: "- a\n- b\n- c\n",
    new: "- a\n- c\n",
  });
  expect([shown.removedBeforeItem({ line: 2, column: 1 }), shown.removedAt(2)]).toEqual([
    [after(1, "- b")],
    [],
  ]);
});

test("Given a removed item before an item whose own first line starts a nested list, when the rendered diff is laid out, then it shows before the outer item alone", () => {
  const shown = renderedDiffOf("@@ -1,2 +1 @@\n-- b\n - - c\n", {
    old: "- b\n- - c\n",
    new: "- - c\n",
  });
  expect([
    shown.removedBeforeItem({ line: 1, column: 1 }),
    shown.removedBeforeItem({ line: 1, column: 3 }),
  ]).toEqual([["- b"], []]);
});

test("Given a paragraph whose last line alone the diff changes, with no context, when the rendered diff is laid out, then the old paragraph shows before the new one from its first line, which lies before the hunk", () => {
  const diff = "@@ -3 +3 @@\n-c\n+C\n";
  expect(renderedDiffOf(diff, { old: "a\nb\nc\n", new: "a\nb\nC\n" }).removedAt(1)).toEqual([
    "a\nb\nc",
  ]);
});

test("Given lines added above a paragraph whose line the diff changes after, when the rendered diff is laid out, then the old paragraph shows before the new one, its first line moved down by the lines added", () => {
  const diff = "@@ -0,0 +1,2 @@\n+w\n+\n@@ -4 +6 @@\n-q\n+Q\n";
  const shown = renderedDiffOf(diff, { old: "x\n\np\nq\n", new: "w\n\nx\n\np\nQ\n" });
  expect(shown.removedAt(5)).toEqual([after(2, "p\nq")]);
});

test("Given a file added whole, when its rendered diff is laid out, then each block is added and none removed", () => {
  const shown = renderedDiffOf("@@ -0,0 +1 @@\n+a\n", { old: "", new: "a\n" });
  expect([
    shown.isAdded({ start: 1, end: 1 }),
    shown.removedAt(1),
    shown.removedAt(undefined),
  ]).toEqual([true, [], []]);
});

test("Given a diff that gives the file's sides, when the sides of its rendered diff are asked, then they're the sides it gives", () => {
  const sides = { old: "a\n", new: "b\n" };
  expect(sidesOfDiff({ diff: "@@ -1 +1 @@\n-a\n+b\n", sides })).toEqual(sides);
});

test("Given the diff of a file added whole, which gives no sides, when the sides of its rendered diff are asked, then they're read from the diff", () => {
  const diff = "--- /dev/null\n+++ b/a.md\n@@ -0,0 +1 @@\n+a\n";
  expect(sidesOfDiff({ diff, sides: null })).toEqual({ old: "", new: "a\n" });
});

test("Given a diff that gives no sides and holds neither whole, as for a diff too large, when the sides of its rendered diff are asked, then there are none", () => {
  expect(sidesOfDiff({ diff: "@@ -1 +1 @@\n-a\n+b\n", sides: null })).toBeUndefined();
});

const ELEMENTS = renderedDiffOf(DIFF, { old: OLD, new: NEW }).elements;

test("Given a line of a removed code block, when the element it lies beside is asked, then it's that line's element on the old side, counted from 1", () => {
  expect(elementOnDiff(ELEMENTS, { start: 10, end: 10, side: "old" })).toBe(6);
});

test("Given a line of the old side that no removed block holds, when the element it lies beside is asked, then it's the file's header, 0", () => {
  expect(elementOnDiff(ELEMENTS, { start: 3, end: 3, side: "old" })).toBe(0);
});

test("Given an added paragraph's line, when the element it lies beside is asked, then it's the new side's element, not the old side's of the same line", () => {
  expect(elementOnDiff(ELEMENTS, { start: 7, end: 7, side: "new" })).toBe(5);
});

test("Given a blank line of the new side, when the element it lies beside is asked, then it's the new side's last element before it", () => {
  expect(elementOnDiff(ELEMENTS, { start: 12, end: 12, side: "new" })).toBe(7);
});

test("Given a line of the new side above every element, when the element it lies beside is asked, then it's the new side's first element", () => {
  const { elements } = renderedDiffOf("@@ -1 +1,3 @@\n-a\n+\n+\n+b\n", {
    old: "a\n",
    new: "\n\nb\n",
  });
  expect(elementOnDiff(elements, { start: 1, end: 1, side: "new" })).toBe(2);
});

test("Given a file removed whole, when the element that a line of the new side lies beside is asked, then it's the file's header, 0", () => {
  const { elements } = renderedDiffOf("@@ -1 +0,0 @@\n-a\n", { old: "a\n", new: "" });
  expect(elementOnDiff(elements, { start: 1, end: 1, side: "new" })).toBe(0);
});

test("Given no lines, as for the whole file, when the element it lies beside is asked, then it's the file's header, 0", () => {
  expect(elementOnDiff(ELEMENTS, undefined)).toBe(0);
});

test("Given the lines of a removed code block's line with its fences, when the lines the file marks are asked, then they run from its first line to the line its element is known by, on the old side", () => {
  expect(markedOnDiff(ELEMENTS, { start: 9, end: 11, side: "old" })).toEqual({
    start: 9,
    end: 10,
    side: "old",
  });
});

test("Given a cell of a table, when the lines the file marks are asked, then they're the cell's own", () => {
  const cell = {
    start: 3,
    end: 3,
    side: "new",
    cell: { column: 1, header: "A", text: "a" },
  } as const;
  expect(markedOnDiff(ELEMENTS, cell)).toEqual(cell);
});

test("Given lines that no element holds, when the lines the file marks are asked, then they're the lines themselves", () => {
  expect(markedOnDiff(ELEMENTS, { start: 3, end: 3, side: "old" })).toEqual({
    start: 3,
    end: 3,
    side: "old",
  });
});

test("Given no lines, as for the whole file, when the lines the file marks are asked, then there are none", () => {
  expect(markedOnDiff(ELEMENTS, undefined)).toBeUndefined();
});
