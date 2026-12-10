import "../browser";
import { expect, test } from "bun:test";
import { leavesIn, treeOf } from "../../../../src/elements/leaves";
import { renderedOf } from "../../../../src/elements/rendered";
import type { Element, ElementContent } from "hast";
import {
  definitionsOf,
  footnotesKept,
  proseOf,
  wordsOf,
} from "../../../../src/elements/translation";

const NO_LABELS = { footnotes: "", backToReference: () => "" };

// The prose of each leaf block of `text`, in its order down the text.
function proseIn(text: string): Array<string | undefined> {
  return leavesIn(treeOf(text)).map(proseOf);
}

test("Given a paragraph with inline code, a link, math, and bold words, when its prose is read, then it is its words as Markdown, each mark kept", () => {
  expect(proseIn("Run `tidy` on [the files](docs/a.md), $x^2$ **at once**.")).toEqual([
    "Run `tidy` on [the files](docs/a.md), $x^2$ **at once**.",
  ]);
});

test("Given a heading, when its prose is read, then it is its words, without the marks of the heading", () => {
  expect(proseIn("## Get **started**")).toEqual(["Get **started**"]);
});

test("Given a paragraph of two lines in a quote, when its prose is read, then it is its two lines, without the quote's marks", () => {
  expect(proseIn("> First line,\n> second line.")).toEqual(["First line,\nsecond line."]);
});

test("Given a paragraph in an item of a list, when its prose is read, then it is its words, without the item's mark", () => {
  expect(proseIn("- An item\n  that goes on.")).toEqual(["An item\nthat goes on."]);
});

test("Given an alert's first paragraph as the page shows it, when its prose is read, then it is its words, without the line that names the alert", () => {
  const text = "> [!NOTE]\n> Read this first.";
  expect(renderedOf(treeOf(text), text, NO_LABELS).shown.map(proseOf)).toEqual([
    "Read this first.",
  ]);
});

test("Given a code block, a diagram, a formula, a table, raw HTML, and a break, when their prose is read, then none of them has any", () => {
  expect(
    proseIn(
      [
        "```sh",
        "tidy --check",
        "```",
        "",
        "```mermaid",
        "flowchart LR",
        "```",
        "",
        "$$",
        "x",
        "$$",
        "",
        "| a |",
        "| - |",
        "| b |",
        "",
        "<div>c</div>",
        "",
        "***",
      ].join("\n"),
    ),
  ).toEqual([undefined, undefined, undefined, undefined, undefined, undefined]);
});

test("Given a paragraph of an image alone, when its prose is read, then it has none", () => {
  expect(proseIn("![](docs/a.png)")).toEqual([undefined]);
});

test("Given an empty heading, when its prose is read, then it has none", () => {
  expect(proseIn("#")).toEqual([undefined]);
});

test("Given a translation of words, when its words are read, then they are the paragraph that its Markdown reads as", () => {
  expect(wordsOf("`tidy --check` を**実行**します。", "")).toEqual(
    treeOf("`tidy --check` を**実行**します。"),
  );
});

test("Given a translation that reads as a list, when its words are read, then they are its text as it stands, in a paragraph", () => {
  expect(wordsOf("1. 手順です。", "")).toEqual({
    type: "root",
    children: [{ type: "paragraph", children: [{ type: "text", value: "1. 手順です。" }] }],
  });
});

test("Given a translation of two paragraphs, when its words are read, then they are its text as it stands, in one paragraph", () => {
  expect(wordsOf("一つ目。\n\n二つ目。", "")).toEqual({
    type: "root",
    children: [{ type: "paragraph", children: [{ type: "text", value: "一つ目。\n\n二つ目。" }] }],
  });
});

test("Given a file with a link's definition in a quote and a footnote's definition, when its definitions are read, then they are each as Markdown, in their order down the file", () => {
  expect(
    definitionsOf(
      treeOf(
        "See [the guide][guide].[^1]\n\n> [guide]: https://example.com/guide\n\n[^1]: A *note*.",
      ),
    ),
  ).toEqual("[guide]: https://example.com/guide\n\n[^1]: A *note*.");
});

test("Given a file with no definitions, when its definitions are read, then they are none", () => {
  expect(definitionsOf(treeOf("See [the guide](https://example.com/guide)."))).toEqual("");
});

test("Given a translation with a reference link and a footnote mark, when its words are read with the file's definitions, then its paragraph holds the link and the mark, the definitions after it", () => {
  const definitions = "[guide]: https://example.com/guide\n\n[^1]: Note.";
  expect(wordsOf("[手引き][guide]を見てください。[^1]", definitions)).toEqual(
    treeOf(`[手引き][guide]を見てください。[^1]\n\n${definitions}`),
  );
});

test("Given a translation that reads as a list, when its words are read with the file's definitions, then they are its text as it stands, in a paragraph", () => {
  expect(wordsOf("1. [手引き][guide]です。", "[guide]: https://example.com/guide")).toEqual({
    type: "root",
    children: [
      { type: "paragraph", children: [{ type: "text", value: "1. [手引き][guide]です。" }] },
    ],
  });
});

// The elements of the words of the first paragraph of `text`, rendered.
function wordsIn(text: string): ElementContent[] {
  const [paragraph] = renderedOf(treeOf(text), text, NO_LABELS).tree.children;
  return paragraph?.type === "element" ? paragraph.children : [];
}

const NOTES = "\n\n[^a]: A.\n\n[^b]: B.";

test("Given a translation that marks the file's footnotes in another order, the second of them twice, when its footnotes are kept, then each mark is the one of the words as written that marks the same footnote, in turn", () => {
  const written = wordsIn(`一[^a]、二[^b]、また二[^b]。${NOTES}`);
  const words = wordsIn(`Two[^b], one[^a], two again[^b].${NOTES}`);
  expect(footnotesKept(words, written)).toEqual([
    words[0],
    written[3],
    words[2],
    written[1],
    words[4],
    written[5],
    words[6],
  ] as ElementContent[]);
});

test("Given a translation with a footnote mark in bold words, when its footnotes are kept, then the mark in the bold words is the one of the words as written", () => {
  const written = wordsIn(`一[^a]、二[^b]。${NOTES}`);
  const words = wordsIn(`**Two[^b]**.${NOTES}`);
  const bold = words[0] as Element;
  expect(footnotesKept(words, written)).toEqual([
    { ...bold, children: [bold.children[0], written[3]] },
    words[1],
  ] as ElementContent[]);
});

test("Given a translation that marks a footnote more often than the words as written, when its footnotes are kept, then the mark past those of the words as written stays as the translation's", () => {
  const written = wordsIn(`一[^a]。${NOTES}`);
  const words = wordsIn(`One[^a], one again[^a].${NOTES}`);
  expect(footnotesKept(words, written)).toEqual([
    words[0],
    written[1],
    words[2],
    words[3],
    words[4],
  ] as ElementContent[]);
});

test("Given a translation with a superscript of its own, when its footnotes are kept, then the superscript stays as the translation's", () => {
  const written = wordsIn(`一[^a]。${NOTES}`);
  const words = wordsIn(`x<sup>2</sup>${NOTES}`);
  expect(footnotesKept(words, written)).toEqual(words);
});
