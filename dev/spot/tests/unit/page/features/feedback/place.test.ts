import { t, setLanguage } from "../../rig";
import "../../browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { nameOf, namePartsOf, nameOfThread } from "../../../../../src/features/feedback/place";

test("Given each kind of place, when the page names it in English, then the file, a line, lines, a cell by its header, and a cell by its column", () => {
  expect([
    nameOf(t, undefined),
    nameOf(t, { start: 5, end: 5 }),
    nameOf(t, { start: 5, end: 9 }),
    nameOf(t, { start: 5, end: 5, cell: { column: 2, header: "Role", text: "x" } }),
    nameOf(t, { start: 5, end: 5, cell: { column: 3, header: "", text: "x" } }),
  ]).toEqual(["the file", "line 5", "lines 5-9", 'line 5, column "Role"', "line 5, column 3"]);
});

test("Given lines of each side of the pull request's diff, when the page names them in English, then it names their side", () => {
  expect([
    nameOf(t, { start: 5, end: 9, side: "old" }),
    nameOf(t, { start: 7, end: 7, side: "new" }),
  ]).toEqual(["lines 5-9 of the old side", "line 7 of the new side"]);
});

test("Given lines of the old side of the diff, when the page names them in Japanese, then it names the side in Japanese", () => {
  setLanguage("ja");
  flush();
  const named = nameOf(t, { start: 5, end: 9, side: "old" });
  setLanguage("en");
  flush();
  expect(named).toBe("旧側の 5〜9 行目");
});

test("Given Japanese, when the page names a line, then it names it in Japanese", () => {
  setLanguage("ja");
  flush();
  const named = nameOf(t, { start: 5, end: 5 });
  setLanguage(undefined);
  flush();
  expect(named).toBe("5 行目");
});

test("Given a thread on a file's lines and a question on no file, when the page names each thread's place, then it names the lines and the question", () => {
  expect([
    nameOfThread(t, { id: "t1", path: "a.md", lines: { start: 5, end: 9 }, exchanges: [] }),
    nameOfThread(t, { id: "t2", path: "a.md", exchanges: [] }),
    nameOfThread(t, { id: "q1", exchanges: [] }),
  ]).toEqual(["lines 5-9", "the file", "your question"]);
});

test("Given a part of a JSON file on a line and on lines, when the page names it in English, then its lines, then its path in the JSON", () => {
  expect([
    nameOf(t, { start: 5, end: 5, jsonPath: "server.port" }),
    nameOf(t, { start: 5, end: 9, jsonPath: "values[2]" }),
  ]).toEqual(["line 5, server.port", "lines 5-9, values[2]"]);
});

test("Given a part of a JSON file, when the page names it in Japanese, then its lines, then its path in the JSON", () => {
  setLanguage("ja");
  flush();
  const named = nameOf(t, { start: 5, end: 9, jsonPath: "values[2]" });
  setLanguage("en");
  flush();
  expect(named).toBe("5〜9 行目の values[2]");
});

test("Given a part of a JSON file and lines of a file, when the page splits each name, then the JSON part's path stands apart from the rest of its name, and the lines have no path", () => {
  expect([
    namePartsOf(t, { start: 10, end: 10, jsonPath: "ost.opportunities[0].solutions[0].target" }),
    namePartsOf(t, { start: 5, end: 9 }),
  ]).toEqual([
    { head: "line 10, ", path: "ost.opportunities[0].solutions[0].target" },
    { head: "lines 5-9", path: "" },
  ]);
});

test("Given a part of a JSON file, when the page splits its name in Japanese, then its path stands last, apart from its lines", () => {
  setLanguage("ja");
  flush();
  const parts = namePartsOf(t, { start: 5, end: 9, jsonPath: "values[2]" });
  setLanguage("en");
  flush();
  expect(parts).toEqual({ head: "5〜9 行目の ", path: "values[2]" });
});
