import { expect, test } from "bun:test";
import { rowFrom1Of, rowsOf } from "../../../../../src/features/diff/rows";

const DIFF = [
  "diff --git a/calc.py b/calc.py",
  "index 1111111..2222222 100644",
  "--- a/calc.py",
  "+++ b/calc.py",
  "@@ -7,3 +7,3 @@ def f2(x):",
  " def f3(x):",
  "-    return x + 3",
  "+    return x * 3",
  " def f4(x):",
  "@@ -40,2 +40,3 @@ def f19(x):",
  "--- a comment that starts as a header does",
  "+# a comment",
  "+def f20(x):",
  " end",
  "\\ No newline at end of file",
  "",
].join("\n");

test("Given a diff of two hunks, when its rows are read, then each removed line is on the old side and each other on the new, by its number there, in order", () => {
  expect(rowsOf(DIFF)).toEqual([
    { side: "new", lineFrom1: 7 },
    { side: "old", lineFrom1: 8 },
    { side: "new", lineFrom1: 8 },
    { side: "new", lineFrom1: 9 },
    { side: "old", lineFrom1: 40 },
    { side: "new", lineFrom1: 40 },
    { side: "new", lineFrom1: 41 },
    { side: "new", lineFrom1: 42 },
  ]);
});

test("Given a file added whole, when its rows are read, then each line is on the new side from 1", () => {
  const added = "--- /dev/null\n+++ b/a.ts\n@@ -0,0 +1,2 @@\n+one\n+two\n";
  expect(rowsOf(added)).toEqual([
    { side: "new", lineFrom1: 1 },
    { side: "new", lineFrom1: 2 },
  ]);
});

test("Given a diff of two hunks with the file's new side, when its rows are read, then the unchanged lines that the diff leaves out are on the new side too, before, between, and after the hunks, in order", () => {
  const diff = "@@ -2,2 +2,2 @@\n-two\n+2\n three\n@@ -5,1 +5,1 @@\n-five\n+5\n";
  expect(rowsOf(diff, "one\n2\nthree\nfour\n5\nsix\n")).toEqual([
    { side: "new", lineFrom1: 1 },
    { side: "old", lineFrom1: 2 },
    { side: "new", lineFrom1: 2 },
    { side: "new", lineFrom1: 3 },
    { side: "new", lineFrom1: 4 },
    { side: "old", lineFrom1: 5 },
    { side: "new", lineFrom1: 5 },
    { side: "new", lineFrom1: 6 },
  ]);
});

test("Given a hunk that only removes lines with the file's new side, when its rows are read, then the unchanged line it follows comes before it and the next after it", () => {
  const diff = "@@ -2,1 +1,0 @@\n-two\n";
  expect(rowsOf(diff, "one\nthree")).toEqual([
    { side: "new", lineFrom1: 1 },
    { side: "old", lineFrom1: 2 },
    { side: "new", lineFrom1: 2 },
  ]);
});

test("Given an expanded line's lines, when the row they lie beside is asked, then it's that line's row among the hunks' rows", () => {
  const diff = "@@ -2,2 +2,2 @@\n-two\n+2\n three\n";
  expect(rowFrom1Of(rowsOf(diff, "one\n2\nthree\nfour\n"), { start: 4, end: 4, side: "new" })).toBe(
    5,
  );
});

test("Given no diff, when its rows are read, then there are none", () => {
  expect(rowsOf("")).toEqual([]);
});

test("Given lines of the old side, when the row they lie beside is asked, then it's the row of their last line on that side", () => {
  expect(rowFrom1Of(rowsOf(DIFF), { start: 8, end: 8, side: "old" })).toBe(2);
});

test("Given lines of the new side, when the row they lie beside is asked, then it's the row of their last line on that side, not the old side's of the same number", () => {
  expect(rowFrom1Of(rowsOf(DIFF), { start: 7, end: 8, side: "new" })).toBe(3);
});

test("Given lines that the diff no longer holds, when the row they lie beside is asked, then it's the file's header, 0", () => {
  expect(rowFrom1Of(rowsOf(DIFF), { start: 20, end: 20, side: "new" })).toBe(0);
});

test("Given no lines, as for the whole file, when the row it lies beside is asked, then it's the file's header, 0", () => {
  expect(rowFrom1Of(rowsOf(DIFF), undefined)).toBe(0);
});
