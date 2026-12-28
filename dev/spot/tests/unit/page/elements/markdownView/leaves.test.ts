import "../../browser";
import { expect, test } from "bun:test";
import type { Code } from "mdast";
import {
  codeStartFrom1Of,
  drawingOf,
  leavesIn,
  linesFrom1Of,
  treeOf,
  unrenderedOf,
} from "../../../../../src/elements/markdownView/leaves";

const TEXT = [
  "---",
  "title: a",
  "---",
  "# Head",
  "",
  "- item",
  "  > quoted",
  "",
  "| a |",
  "| - |",
  "| 1 |",
  "",
  "$$",
  "x",
  "$$",
  "",
  "***",
  "",
  "<div>raw</div>",
  "",
  "    indented",
].join("\n");

test("Given Markdown of every kind of leaf, a list and a quote among them, when its leaves are listed, then each leaf shows in its order and the list and the quote hold theirs", () => {
  expect(leavesIn(treeOf(TEXT)).map((leaf) => leaf.type)).toEqual([
    "yaml",
    "heading",
    "paragraph",
    "paragraph",
    "table",
    "math",
    "thematicBreak",
    "html",
    "code",
  ]);
});

test("Given an empty text, when its leaves are listed, then there are none", () => {
  expect(leavesIn(treeOf(""))).toEqual([]);
});

test("Given a text node, which holds no block, when its leaves are listed, then there are none", () => {
  expect(leavesIn({ type: "text", value: "a" })).toEqual([]);
});

test("Given a paragraph over two lines after a heading, when the lines it comes from are asked, then they're its first and its last line", () => {
  const [, paragraph] = leavesIn(treeOf("# a\n\nb\nc\n"));
  expect(paragraph === undefined ? undefined : linesFrom1Of(paragraph)).toEqual({
    start: 3,
    end: 4,
  });
});

test("Given a sentence with prices, a formula, and code, when it's read, then the formula alone is math, as GitHub ends none at a dollar sign right after a space or right before a digit", () => {
  const [paragraph] = leavesIn(treeOf("約 $0.41（$0.13）、`tidy` で $2。式は $x^2$ です。"));
  const parts = paragraph !== undefined && "children" in paragraph ? paragraph.children : [];
  expect(parts.map((part) => [part.type, "value" in part ? part.value : undefined])).toEqual([
    ["text", "約 $0.41（$0.13）、"],
    ["inlineCode", "tidy"],
    ["text", " で $2。式は "],
    ["inlineMath", "x^2"],
    ["text", " です。"],
  ]);
});

function codeIn(text: string): Code {
  const code = leavesIn(treeOf(text)).find((leaf) => leaf.type === "code");
  if (code === undefined) throw new Error(`the text holds no code block: ${text}`);
  return code;
}

test("Given a fenced code block of backticks, when the line its code starts on is asked, then it's the line after the fence", () => {
  const text = "# a\n\n```ts\nconst a = 1;\n```\n";
  expect(codeStartFrom1Of(codeIn(text), text)).toBe(4);
});

test("Given a fenced code block of tildes in a list, when the line its code starts on is asked, then it's the line after the fence", () => {
  const text = "- item\n\n  ~~~\n  code\n  ~~~\n";
  expect(codeStartFrom1Of(codeIn(text), text)).toBe(4);
});

test("Given an indented code block, when the line its code starts on is asked, then it's its own first line", () => {
  const text = "a\n\n    code\n";
  expect(codeStartFrom1Of(codeIn(text), text)).toBe(3);
});

test("Given a code block with no position, when the line its code starts on is asked, then it's the first", () => {
  expect(codeStartFrom1Of({ type: "code", value: "a" }, "a")).toBe(1);
});

test("Given code blocks of Mermaid, math and TypeScript, when how the page draws each is asked, then a diagram, a formula, and none", () => {
  expect([
    drawingOf({ type: "code", lang: "Mermaid", value: "" }),
    drawingOf({ type: "code", lang: "math", value: "" }),
    drawingOf({ type: "code", lang: "ts", value: "" }),
    drawingOf({ type: "code", value: "" }),
  ]).toEqual(["diagram", "formula", undefined, undefined]);
});

test("Given code blocks of GeoJSON, TopoJSON, STL and others, when what GitHub draws them as is asked, then each's name, and none for the rest", () => {
  expect([
    unrenderedOf({ type: "code", lang: "geojson", value: "" }),
    unrenderedOf({ type: "code", lang: "TopoJSON", value: "" }),
    unrenderedOf({ type: "code", lang: "stl", value: "" }),
    unrenderedOf({ type: "code", lang: "toString", value: "" }),
    unrenderedOf({ type: "code", value: "" }),
  ]).toEqual(["GeoJSON", "TopoJSON", "STL", undefined, undefined]);
});
