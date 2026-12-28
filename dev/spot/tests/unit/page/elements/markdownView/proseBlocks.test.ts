import "../../browser";
import { expect, test } from "bun:test";
import { treeOf } from "../../../../../src/elements/markdownView/leaves";
import { renderedOf } from "../../../../../src/elements/markdownView/rendered";
import type { Element, ElementContent } from "hast";
import {
  blocksIn,
  cellWordsOf,
  definitionsOf,
  footnotesKept,
  proseBlocksOf,
  proseIn as proseByBlockIn,
  wordsOf,
} from "../../../../../src/elements/markdownView/proseBlocks";

const NO_LABELS = { footnotes: "", backToReference: () => "" };

function proseIn(text: string): Array<string | undefined> {
  const tree = treeOf(text);
  const prose = proseByBlockIn(tree);
  return blocksIn(tree).map((block) => prose.get(block));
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

test("Given a paragraph with a hard line break by a backslash and one by two spaces, when its prose is read, then each is a tag, and a backslash that breaks no line stays", () => {
  expect(proseIn("One.\\\nTwo.  \nThree \\\\\nfour.")).toEqual([
    "One.<br>Two.<br>Three \\\\\nfour.",
  ]);
});

test.each([
  ["bold words over it", "**One.\\\nTwo.** Three.", ["**One.**", "**Two.** Three."]],
  [
    "a link and slanted bold words over it",
    "[a\\\nb](docs/a.md) ***c\\\nd***",
    ["[a](docs/a.md)", "[b](docs/a.md) ***c***", "***d***"],
  ],
  ["bold words that end at it", "**One.<br>** Two.", ["**One.**", "Two."]],
  ["spaces around its tag", "One. <br> two **b <br/>\nc**", ["One.", "two **b**", "**c**"]],
  ["another right after it", "One.<br><br>Two.", ["One.", "", "Two."]],
  ["a link with no text before it", "[](docs/a.md)One.<br>Two.", ["[](docs/a.md)One.", "Two."]],
  ["code that names its tag before it", "Write `<br>`.\\\nTwo.", ["Write `<br>`.", "Two."]],
])(
  "Given a paragraph with a hard line break and %s, when its prose is taken, then each line between the breaks is Markdown of its own",
  (_, text, lines) => {
    expect(proseBlocksOf(text).map((block) => block.lines)).toEqual([lines]);
  },
);

test("Given a paragraph of line breaks' tags alone, when its prose is read, then it has none", () => {
  expect(proseIn("<br> <br>")).toEqual([undefined]);
});

test("Given a paragraph in an item of a list, when its prose is read, then it is its words, without the item's mark", () => {
  expect(proseIn("- An item\n  that goes on.")).toEqual(["An item\nthat goes on."]);
});

test("Given an alert's first paragraph as the page shows it, when its prose is read, then it is its words, without the line that names the alert", () => {
  const text = "> [!NOTE]\n> Read this first.";
  const tree = treeOf(text);
  renderedOf(tree, text, NO_LABELS);
  expect([...proseByBlockIn(tree).values()]).toEqual(["Read this first."]);
});

test("Given a code block, a diagram, a formula, raw HTML, and a break, when their prose is read, then none of them has any", () => {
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
        "<div>c</div>",
        "",
        "***",
      ].join("\n"),
    ),
  ).toEqual([undefined, undefined, undefined, undefined, undefined]);
});

test("Given a table, when its prose is read, then it is the words of each cell alone, row by row, as Markdown, each mark kept", () => {
  expect(
    proseIn(
      [
        "| Option | What it does |",
        "| :-- | --: |",
        "| **Check** | Runs `a \\| b` on [the files](docs/a.md)<br>at once |",
      ].join("\n"),
    ),
  ).toEqual([
    "Option",
    "What it does",
    "**Check**",
    "Runs `a | b` on [the files](docs/a.md)<br>at once",
  ]);
});

test.each([
  ["nothing", ""],
  ["a number", "1,024"],
  ["a mark", "✓"],
  ["an emoji's shortcode", ":white_check_mark:"],
  ["code alone", "`tidy --check`"],
  ["a formula alone", "$x$"],
  ["raw HTML alone", "<br>"],
  ["a footnote's mark alone", "[^a]"],
  ["an image with no words", "![](docs/a.png)"],
  ["a bare URL", "https://example.com/guide"],
])("Given a cell of a table that holds %s, when its prose is read, then it has none", (_, cell) => {
  expect(proseIn(`| ${cell} |\n| - |\n\n[^a]: 1`)[0]).toBeUndefined();
});

test.each([
  ["the text of a link", "[the guide](docs/guide.md)"],
  ["the alt text of an image", "![A folder](docs/a.png)"],
])(
  "Given a cell of a table whose words are %s, when its prose is read, then it is the cell's Markdown",
  (_, cell) => {
    expect(proseIn(`| ${cell} |\n| - |`)).toEqual([cell]);
  },
);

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

test("Given a cell's translation with a bar, an escaped bar, and a line break, when its words are read, then they are one cell that holds each bar, on one line", () => {
  expect(cellWordsOf("`a | b` か\n**c** \\| d", "")).toEqual(
    treeOf("| `a \\| b` か **c** \\| d |\n| - |\n\n"),
  );
});

test("Given a cell's translation with a reference link, when its words are read with the file's definitions, then the cell holds the link, the definitions after its table", () => {
  const definitions = "[guide]: https://example.com/guide";
  expect(cellWordsOf("[手引き][guide]", definitions)).toEqual(
    treeOf(`| [手引き][guide] |\n| - |\n\n${definitions}`),
  );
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

function wordsIn(text: string): ElementContent[] {
  const [paragraph] = renderedOf(treeOf(text), text, NO_LABELS).tree.children;
  return paragraph?.type === "element" ? paragraph.children : [];
}

function elementOf(content: ElementContent | undefined): Element {
  if (content?.type !== "element") throw new Error("the words start with no element");
  return content;
}

const NOTES = "\n\n[^a]: A.\n\n[^b]: B.";

test("Given a translation that marks the file's footnotes in another order, the second of them twice, when its footnotes are kept, then each mark is the one of the words as written that marks the same footnote, in turn", () => {
  const written = wordsIn(`一[^a]、二[^b]、また二[^b]。${NOTES}`);
  const words = wordsIn(`Two[^b], one[^a], two again[^b].${NOTES}`);
  expect<unknown>(footnotesKept(words, written)).toEqual([
    words[0],
    written[3],
    words[2],
    written[1],
    words[4],
    written[5],
    words[6],
  ]);
});

test("Given a translation with a footnote mark in bold words, when its footnotes are kept, then the mark in the bold words is the one of the words as written", () => {
  const written = wordsIn(`一[^a]、二[^b]。${NOTES}`);
  const words = wordsIn(`**Two[^b]**.${NOTES}`);
  const bold = elementOf(words[0]);
  expect<unknown>(footnotesKept(words, written)).toEqual([
    { ...bold, children: [bold.children[0], written[3]] },
    words[1],
  ]);
});

test("Given a translation that marks a footnote more often than the words as written, when its footnotes are kept, then the mark past those of the words as written stays as the translation's", () => {
  const written = wordsIn(`一[^a]。${NOTES}`);
  const words = wordsIn(`One[^a], one again[^a].${NOTES}`);
  expect<unknown>(footnotesKept(words, written)).toEqual([
    words[0],
    written[1],
    words[2],
    words[3],
    words[4],
  ]);
});

test("Given a translation with a superscript of its own, when its footnotes are kept, then the superscript stays as the translation's", () => {
  const written = wordsIn(`一[^a]。${NOTES}`);
  const words = wordsIn(`x<sup>2</sup>${NOTES}`);
  expect(footnotesKept(words, written)).toEqual(words);
});

test("Given a file with a heading, a paragraph, code, an alert, and a table, when its prose is taken, then each block comes in order with its line, a heading with its level, and the code, the alert's first line, and a cell of a number alone are left out", () => {
  const markdown = [
    "## Get **started**",
    "",
    "Run `tidy`.",
    "",
    "```sh",
    "tidy",
    "```",
    "",
    "> [!NOTE]",
    "> Read this first.",
    "",
    "| Part | Size |",
    "| --- | --- |",
    "| Page | 12 |",
  ].join("\n");
  expect(proseBlocksOf(markdown)).toEqual([
    { text: "Get **started**", words: "Get started", lineFrom1: 1, headingLevel: 2 },
    { text: "Run `tidy`.", words: "Run tidy.", lineFrom1: 3 },
    { text: "Read this first.", words: "Read this first.", lineFrom1: 9 },
    { text: "Part", words: "Part", lineFrom1: 12 },
    { text: "Size", words: "Size", lineFrom1: 12 },
    { text: "Page", words: "Page", lineFrom1: 14 },
  ]);
});
