import { expect, test } from "bun:test";
import { blocksOf } from "../../../../../src/features/sheet/textBlocks";

test("Given a plain-text file with no line, when its blocks are read, then it has none", () => {
  expect(blocksOf([])).toEqual([]);
});

test("Given a plain-text file of blank lines alone, when its blocks are read, then it has none", () => {
  expect(blocksOf(["", "  ", "\t"])).toEqual([]);
});

test("Given a plain-text file of one line, when its blocks are read, then that line is its one block", () => {
  expect(blocksOf(["One line."])).toEqual([
    { text: "One line.", linesFrom1: { start: 1, end: 1 } },
  ]);
});

test("Given a plain-text file of paragraphs between blank lines, when its blocks are read, then each paragraph is a block, with its lines as written and the lines it comes from", () => {
  expect(blocksOf(["", "First line,", "  then the second.", "   ", "", "Another."])).toEqual([
    { text: "First line,\n  then the second.", linesFrom1: { start: 2, end: 3 } },
    { text: "Another.", linesFrom1: { start: 6, end: 6 } },
  ]);
});
