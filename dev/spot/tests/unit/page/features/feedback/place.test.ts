import "../../browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { setLanguage } from "../../../../../src/i18n/language";
import { nameOf, nameOfThread } from "../../../../../src/features/feedback/place";

test("Given each kind of place, when the page names it in English, then the file, a line, lines, a cell by its header, and a cell by its column", () => {
  expect([
    nameOf(undefined),
    nameOf({ start: 5, end: 5 }),
    nameOf({ start: 5, end: 9 }),
    nameOf({ start: 5, end: 5, cell: { column: 2, header: "Role", text: "x" } }),
    nameOf({ start: 5, end: 5, cell: { column: 3, header: "", text: "x" } }),
  ]).toEqual(["the file", "line 5", "lines 5-9", 'line 5, column "Role"', "line 5, column 3"]);
});

test("Given lines of each side of the pull request's diff, when the page names them in English, then it names their side", () => {
  expect([
    nameOf({ start: 5, end: 9, side: "old" }),
    nameOf({ start: 7, end: 7, side: "new" }),
  ]).toEqual(["lines 5-9 of the old side", "line 7 of the new side"]);
});

test("Given lines, lines of a side of the diff, and a cell, each with selected text, when the page names them in English, then it names each place, then the text", () => {
  expect([
    nameOf({ start: 5, end: 9, text: "the words" }),
    nameOf({ start: 7, end: 7, side: "new", text: "words" }),
    nameOf({ start: 5, end: 5, cell: { column: 2, header: "Role", text: "Owner" }, text: "Own" }),
  ]).toEqual([
    'lines 5-9, "the words"',
    'line 7 of the new side, "words"',
    'line 5, column "Role", "Own"',
  ]);
});

test("Given lines with selected text, when the page names them in Japanese, then it names the text in Japanese quotes", () => {
  setLanguage("ja");
  flush();
  const named = nameOf({ start: 5, end: 9, text: "the words" });
  setLanguage("en");
  flush();
  expect(named).toBe("5〜9 行目の「the words」");
});

test("Given lines of the old side of the diff, when the page names them in Japanese, then it names the side in Japanese", () => {
  setLanguage("ja");
  flush();
  const named = nameOf({ start: 5, end: 9, side: "old" });
  setLanguage("en");
  flush();
  expect(named).toBe("旧側の 5〜9 行目");
});

test("Given Japanese, when the page names a line, then it names it in Japanese", () => {
  setLanguage("ja");
  flush();
  const named = nameOf({ start: 5, end: 5 });
  setLanguage(undefined);
  flush();
  expect(named).toBe("5 行目");
});

test("Given a thread on a file's lines and a question on no file, when the page names each thread's place, then it names the lines and the question", () => {
  expect([
    nameOfThread({ id: "t1", path: "a.md", lines: { start: 5, end: 9 }, exchanges: [] }),
    nameOfThread({ id: "t2", path: "a.md", exchanges: [] }),
    nameOfThread({ id: "q1", exchanges: [] }),
  ]).toEqual(["lines 5-9", "the file", "your question"]);
});
