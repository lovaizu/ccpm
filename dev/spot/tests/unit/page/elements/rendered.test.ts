import "../browser";
import { expect, test } from "bun:test";
import type { Nodes, Root } from "hast";
import { parse } from "yaml";
import { treeOf } from "../../../../src/elements/leaves";
import { renderedOf, type Mark } from "../../../../src/elements/rendered";

const LABELS = {
  footnotes: "Footnotes",
  backToReference: (reference: number, again: number | undefined) =>
    `Back to reference ${reference}${again === undefined ? "" : `-${again}`}`,
};

function render(text: string, readYaml?: (source: string) => unknown) {
  return renderedOf(treeOf(text), text, { ...LABELS, readYaml });
}

function elementsOf(
  tree: Root,
  marks: Map<string, Mark>,
): Array<{ tag: string; mark?: Mark; id?: unknown }> {
  const found: Array<{ tag: string; mark?: Mark; id?: unknown }> = [];
  const visit = (node: Nodes) => {
    if (node.type === "element") {
      const key = node.properties.dataSpot;
      const mark = typeof key === "string" ? marks.get(key) : undefined;
      found.push({
        tag: node.tagName,
        ...(mark && { mark }),
        ...(node.properties.id !== undefined && { id: node.properties.id }),
      });
    }
    if ("children" in node) node.children.forEach(visit);
  };
  visit(tree);
  return found;
}

function leavesOf(marks: Map<string, Mark>): Extract<Mark, { kind: "leaf" }>[] {
  return [...marks.values()].filter((mark) => mark.kind === "leaf");
}

const kindsOf = (text: string) => {
  const { tree, marks } = render(text);
  return elementsOf(tree, marks).map(({ tag, mark }) =>
    mark === undefined ? tag : `${tag}:${mark.kind}`,
  );
};

test("Given headings of the same name, when the Markdown is rendered, then each takes GitHub's id behind its prefix, the second numbered", () => {
  const { tree, marks } = render("## Get started\n\n## Get started\n");
  expect(elementsOf(tree, marks).map((each) => each.id)).toEqual([
    "user-content-get-started",
    "user-content-get-started-1",
  ]);
});

test("Given a paragraph, a rule and a table, when the Markdown is rendered, then each is a marked leaf, and each cell of the table is marked with its line, column, header and text", () => {
  const text = "Text\n\n---\n\n| Name | Role |\n| - | - |\n| spot | page |\n";
  const { tree, marks, shown } = render(text);
  const cells = [...marks.values()].filter((mark) => mark.kind === "cell");
  const [name, role, spot, page] = shown.flatMap((leaf) =>
    leaf.type === "table" ? leaf.children.flatMap((row) => row.children) : [],
  );
  expect<unknown>([shown.map((leaf) => leaf.type), cells]).toEqual([
    ["paragraph", "thematicBreak", "table"],
    [
      { kind: "cell", cell: name, lineFrom1: 5, columnFrom1: 1, header: "Name", text: "Name" },
      { kind: "cell", cell: role, lineFrom1: 5, columnFrom1: 2, header: "Role", text: "Role" },
      { kind: "cell", cell: spot, lineFrom1: 7, columnFrom1: 1, header: "Name", text: "spot" },
      { kind: "cell", cell: page, lineFrom1: 7, columnFrom1: 2, header: "Role", text: "page" },
    ],
  ]);
  void tree;
});

test("Given a code block, a block of math and math within a line, when the Markdown is rendered, then the blocks are empty marked leaves and the formula is marked with its TeX", () => {
  const { tree, marks } = render("```ts\na\n```\n\n$$\nx\n$$\n\nIt's $y^2$.\n");
  expect(
    elementsOf(tree, marks).map(({ tag, mark }) => [
      tag,
      mark?.kind === "leaf" ? mark.leaf.type : mark,
    ]),
  ).toEqual([
    ["pre", "code"],
    ["div", "math"],
    ["p", "paragraph"],
    ["span", { kind: "formula", tex: "y^2" }],
  ]);
});

test("Given front matter and the YAML reader, when the Markdown is rendered, then the front matter shows as GitHub's table", () => {
  const kinds = kindsOf("---\ntitle: a\n---\n");
  const { tree, marks } = render("---\ntitle: a\n---\n", parse);
  expect([kinds, elementsOf(tree, marks).map((each) => each.tag)]).toEqual([
    ["pre:leaf"],
    ["table", "thead", "tr", "th", "tbody", "tr", "td"],
  ]);
});

test("Given front matter that the reader can't read, when the Markdown is rendered, then it shows as its source", () => {
  const { tree, marks } = render("---\n- a\n---\n", parse);
  expect(elementsOf(tree, marks).map((each) => each.tag)).toEqual(["pre"]);
});

test("Given a tight list with a task, when the Markdown is rendered, then the task's box leads its paragraph and each paragraph is a tight leaf", () => {
  const { tree, marks } = render("- [x] done\n- plain\n");
  expect([
    elementsOf(tree, marks).map((each) => each.tag),
    leavesOf(marks).map((mark) => mark.tight),
  ]).toEqual([
    ["ul", "li", "p", "input", "li", "p"],
    [true, true],
  ]);
});

test("Given a list whose second item starts a nested list on its own line, when the Markdown is rendered, then each item is marked with the line and the column it starts at, in its order down the text", () => {
  const { tree, marks } = render("- a\n- - b\n");
  expect(
    elementsOf(tree, marks)
      .filter((each) => each.mark?.kind === "item")
      .map((each) => each.mark),
  ).toEqual([
    { kind: "item", startFrom1: { line: 1, column: 1 } },
    { kind: "item", startFrom1: { line: 2, column: 1 } },
    { kind: "item", startFrom1: { line: 2, column: 3 } },
  ]);
});

test("Given a loose list, when the Markdown is rendered, then its paragraphs aren't tight", () => {
  const { marks } = render("- one\n\n- two\n");
  expect(leavesOf(marks).map((mark) => mark.tight)).toEqual([false, false]);
});

test("Given an item of two paragraphs in a tight-looking list, when the Markdown is rendered, then its paragraphs aren't tight", () => {
  const { marks } = render("- one\n\n  more\n- two\n");
  expect(leavesOf(marks).map((mark) => mark.tight)).toEqual([false, false, false]);
});

test("Given alerts named in any case, one empty, a marker with text after it, and a quote of a list, when the Markdown is rendered, then each alert is a marked div without its first line and the others stay quotes", () => {
  const { marks, tree } = render(
    "> [!NOTE]\n> A note.\n\n> [!tip]\n> A tip.\n\n> [!WARNING]\n\n> [!NOTE] with text\n\n> - list\n",
  );
  expect([
    [...marks.values()].filter((mark) => mark.kind === "alert"),
    elementsOf(tree, marks).map((each) => each.tag),
  ]).toEqual([
    [
      { kind: "alert", alert: "note" },
      { kind: "alert", alert: "tip" },
      { kind: "alert", alert: "warning" },
    ],
    ["div", "p", "div", "p", "div", "blockquote", "p", "blockquote", "ul", "li", "p"],
  ]);
});

test("Given a quote whose first line holds emphasis first, when the Markdown is rendered, then it's no alert", () => {
  const { marks } = render("> *[!NOTE]*\n");
  expect([...marks.values()].some((mark) => mark.kind === "alert")).toBe(false);
});

test("Given details that hold other blocks and an HTML comment, when the Markdown is rendered, then the summary, which lies whole in one block of raw HTML, is a leaf inside its details, and neither the closing tag nor the comment shows", () => {
  const text = "<details>\n<summary>More</summary>\n\nInside.\n\n</details>\n\n<!-- hidden -->\n";
  const { marks, shown } = render(text);
  const raw = [...marks.values()].filter(
    (mark) => mark.kind === "leaf" && mark.leaf.type === "html",
  );
  expect([
    raw.map((mark) => mark.kind === "leaf" && mark.inside),
    shown.map((leaf) => leaf.type),
  ]).toEqual([[true], ["html", "paragraph"]]);
});

test("Given raw HTML of a script and a handler, when the Markdown is rendered, then neither reaches the page", () => {
  const { tree, marks } = render(
    '<script>alert(1)</script>\n\n<img src="a.png" onerror="alert(1)">\n',
  );
  const img = tree.children.find((child) => child.type === "element");
  expect([
    elementsOf(tree, marks).map((each) => each.tag),
    JSON.stringify(img?.properties).includes("onerror"),
  ]).toEqual([["img"], false]);
});

test("Given a footnote referred to twice, when the Markdown is rendered, then its links back take the labels, the second numbered", () => {
  const { tree } = render("One[^1] two[^1].\n\n[^1]: Note.\n");
  const labels: string[] = [];
  const visit = (node: Nodes) => {
    if (node.type === "element" && typeof node.properties.ariaLabel === "string")
      labels.push(node.properties.ariaLabel);
    if ("children" in node) node.children.forEach(visit);
  };
  visit(tree);
  expect(labels).toEqual(["Back to reference 1", "Back to reference 1-2"]);
});

test("Given a table row with more cells than its header, when the Markdown is rendered, then each cell the row keeps is marked", () => {
  const { marks } = render("| a |\n| - |\n| 1 | 2 |\n");
  expect([...marks.values()].filter((mark) => mark.kind === "cell").length).toBe(2);
});

test("Given a tight list that holds a list, when the Markdown is rendered, then the paragraphs are tight leaves and the inner list is no leaf", () => {
  const { marks } = render("- a\n  - b\n");
  expect(leavesOf(marks).map((mark) => mark.tight)).toEqual([true, true]);
});

test("Given a tight list whose item holds a block of raw HTML, when the Markdown is rendered, then the block is a leaf that isn't tight, as only a paragraph of a tight item is", () => {
  const { marks } = render("- <div>x</div>\n- b\n");
  expect(leavesOf(marks).map((mark) => [mark.leaf.type, mark.tight])).toEqual([
    ["html", false],
    ["paragraph", true],
  ]);
});

// A syntax tree that a reader other than treeOf() made, with no positions, as mdast allows.
const unplaced: import("mdast").Root = {
  type: "root",
  children: [
    {
      type: "listItem",
      spread: undefined,
      checked: true,
      children: [{ type: "code", value: "a" }],
    },
    {
      type: "tableRow",
      children: [{ type: "tableCell", children: [{ type: "text", value: "x" }] }],
    },
    { type: "html", value: "<b>bold</b>" },
    { type: "paragraph", children: [{ type: "text", value: "p" }] },
  ],
};

test("Given a syntax tree with no positions, a task item outside a list whose first block isn't a paragraph, and a row outside a table, when it's rendered, then the box gets a paragraph of its own, the row shows nothing, as HTML holds no row outside a table, and the raw HTML is no leaf", () => {
  const { tree, marks, shown } = renderedOf(unplaced, "", LABELS);
  expect([
    elementsOf(tree, marks).map(({ tag }) => tag),
    [...marks.values()].filter((mark) => mark.kind === "cell"),
    shown.map((leaf) => leaf.type),
  ]).toEqual([["li", "p", "input", "pre", "b", "p"], [], ["code", "paragraph"]]);
});

// A paragraph and a heading whose words a diff marked, as the rendered diff of a Markdown file marks
// them.
function changedTreeOf(): import("mdast").Root {
  const tree = treeOf("## Use tidy now\n\nRun it\n");
  const [heading, paragraph] = tree.children;
  if (heading?.type !== "heading" || paragraph?.type !== "paragraph") throw new Error("no blocks");
  heading.children = [
    { type: "text", value: "Use tidy " },
    { type: "change", change: "removed", children: [{ type: "text", value: "now" }] },
    {
      type: "change",
      change: "added",
      apart: true,
      children: [{ type: "text", value: "today" }],
    },
  ];
  paragraph.children = [
    { type: "text", value: "Run " },
    { type: "change", change: "added", children: [{ type: "inlineCode", value: "it" }] },
  ];
  return tree;
}

test("Given words that a diff added and removed, when the Markdown is rendered, then each added one is an ins and each removed one a del, marked with its change and whether it stands apart", () => {
  const { tree, marks } = renderedOf(changedTreeOf(), "", LABELS);
  expect(
    elementsOf(tree, marks)
      .filter(({ mark }) => mark?.kind === "change")
      .map(({ tag, mark }) => [tag, mark]),
  ).toEqual([
    ["del", { kind: "change", change: "removed", apart: false }],
    ["ins", { kind: "change", change: "added", apart: true }],
    ["ins", { kind: "change", change: "added", apart: false }],
  ]);
});

test("Given a heading with words that a diff removed, when the Markdown is rendered, then its id leaves them out", () => {
  const { tree, marks } = renderedOf(changedTreeOf(), "", LABELS);
  expect(elementsOf(tree, marks)[0]?.id).toBe("user-content-use-tidy-today");
});
