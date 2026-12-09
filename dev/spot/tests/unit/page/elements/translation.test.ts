import "../browser";
import { expect, test } from "bun:test";
import { leavesIn, treeOf } from "../../../../src/elements/leaves";
import { renderedOf } from "../../../../src/elements/rendered";
import { proseOf, wordsOf } from "../../../../src/elements/translation";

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
  expect(wordsOf("`tidy --check` を**実行**します。")).toEqual(
    treeOf("`tidy --check` を**実行**します。"),
  );
});

test("Given a translation that reads as a list, when its words are read, then they are its text as it stands, in a paragraph", () => {
  expect(wordsOf("1. 手順です。")).toEqual({
    type: "root",
    children: [{ type: "paragraph", children: [{ type: "text", value: "1. 手順です。" }] }],
  });
});

test("Given a translation of two paragraphs, when its words are read, then they are its text as it stands, in one paragraph", () => {
  expect(wordsOf("一つ目。\n\n二つ目。")).toEqual({
    type: "root",
    children: [{ type: "paragraph", children: [{ type: "text", value: "一つ目。\n\n二つ目。" }] }],
  });
});
