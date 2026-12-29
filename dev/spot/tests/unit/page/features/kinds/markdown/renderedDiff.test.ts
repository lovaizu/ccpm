import "../../../browser";
import { expect, test } from "bun:test";
import {
  elementFrom1OnDiff,
  markedOnDiff,
  proseOnDiff,
  renderedDiffOf,
} from "../../../../../../src/features/kinds/markdown/renderedDiff";
import { treeOf } from "../../../../../../src/elements/markdownView/leaves";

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

const after = (count: number, text: string) => "\n".repeat(count) + text;

test("Given a README whose paragraph and code changed, with no word marked, when its rendered diff is laid out, then each removed block shows before the new block that takes its place, by its lines of the old side", () => {
  const shown = renderedDiffOf(DIFF, { old: OLD, new: NEW }, false);
  expect([shown.removedAt(7), shown.removedAt(9), shown.removedAt(5)]).toEqual([
    [after(6, "Install tidy with pip:")],
    [after(8, "```console\npip install tidy\n```")],
    [],
  ]);
});

test("Given a README whose paragraph and code changed, when its rendered diff is laid out, then nothing shows after its last block", () => {
  expect(renderedDiffOf(DIFF, { old: OLD, new: NEW }, true).removedAt(undefined)).toEqual([]);
});

test("Given a README whose paragraph and code changed, when its blocks are asked whether they're added, then each that holds an added line is, and each other isn't", () => {
  const { isAdded } = renderedDiffOf(DIFF, { old: OLD, new: NEW }, true);
  expect([
    isAdded({ start: 7, end: 7 }),
    isAdded({ start: 9, end: 11 }),
    isAdded({ start: 5, end: 5 }),
  ]).toEqual([true, true, false]);
});

test("Given a README whose paragraph and code changed, with no word marked, when its rendered diff's elements are listed, then each removed one comes before the new one that takes its place, each with its side, in order down the page", () => {
  expect(renderedDiffOf(DIFF, { old: OLD, new: NEW }, false).elements).toEqual([
    { side: "new", lines: { start: 1, end: 1 }, atFrom1: 1 },
    { side: "new", lines: { start: 3, end: 3 }, atFrom1: 3 },
    { side: "new", lines: { start: 5, end: 5 }, atFrom1: 5 },
    { side: "old", lines: { start: 7, end: 7 }, atFrom1: 7 },
    { side: "new", lines: { start: 7, end: 7 }, atFrom1: 7 },
    { side: "old", lines: { start: 9, end: 11 }, atFrom1: 10 },
    { side: "new", lines: { start: 9, end: 11 }, atFrom1: 10 },
    { side: "new", lines: { start: 13, end: 13 }, atFrom1: 13 },
  ]);
});

test("Given a README whose paragraph changed a word, with words marked, when its rendered diff is laid out, then the paragraph shows once, rewritten, and its old copy nowhere", () => {
  const shown = renderedDiffOf(DIFF, { old: OLD, new: NEW }, true);
  expect([
    shown.removedAt(7),
    shown.isRewritten({ start: 7, end: 7 }),
    shown.isRewritten({ start: 9, end: 11 }),
    shown.elements.filter((element) => element.side === "old"),
  ]).toEqual([[], true, false, [{ side: "old", lines: { start: 9, end: 11 }, atFrom1: 10 }]]);
});

test("Given a README whose paragraph changed a word, with words marked, when the words are marked in the tree of the new side, then the paragraph holds its words with the old word removed and the new one added", () => {
  const tree = treeOf(NEW);
  renderedDiffOf(DIFF, { old: OLD, new: NEW }, true).markWordsIn(tree);
  expect(tree.children[3]).toMatchObject({
    type: "paragraph",
    children: [
      { type: "text", value: "Install tidy with " },
      { type: "change", change: "removed", children: [{ type: "text", value: "pip" }] },
      { type: "change", change: "added", children: [{ type: "text", value: "pipx" }] },
      { type: "text", value: ":" },
    ],
  });
});

test("Given a paragraph of two lines whose second line alone changed a word, with words marked, when the rendered diff is laid out, then it shows once, rewritten", () => {
  const shown = renderedDiffOf(
    "@@ -1,2 +1,2 @@\n Install tidy with pipx.\n-Run it on each file now.\n+Run it on each file today.\n",
    {
      old: "Install tidy with pipx.\nRun it on each file now.\n",
      new: "Install tidy with pipx.\nRun it on each file today.\n",
    },
    true,
  );
  expect([shown.removedAt(1), shown.isRewritten({ start: 1, end: 2 })]).toEqual([[], true]);
});

test("Given an item of a list whose text changed a word, with words marked, when the rendered diff is laid out, then the item shows once, rewritten, with no removed item before it", () => {
  const shown = renderedDiffOf(
    "@@ -1,2 +1,2 @@\n - a\n-- one two three\n+- one two four\n",
    {
      old: "- a\n- one two three\n",
      new: "- a\n- one two four\n",
    },
    true,
  );
  expect([
    shown.removedBeforeItem({ line: 2, column: 1 }),
    shown.isRewritten({ start: 2, end: 2 }),
  ]).toEqual([[], true]);
});

test("Given a heading that changed its depth and a word, with words marked, when the rendered diff is laid out, then the old heading shows before the new one", () => {
  const shown = renderedDiffOf(
    "@@ -1 +1 @@\n-## Use tidy now\n+### Use tidy today\n",
    {
      old: "## Use tidy now\n",
      new: "### Use tidy today\n",
    },
    true,
  );
  expect([shown.removedAt(1), shown.isRewritten({ start: 1, end: 1 })]).toEqual([
    ["## Use tidy now"],
    false,
  ]);
});

test("Given a heading of one depth that changed a word, with words marked, when the rendered diff is laid out, then it shows once, rewritten", () => {
  const shown = renderedDiffOf(
    "@@ -1 +1 @@\n-## Use tidy now\n+## Use tidy today\n",
    {
      old: "## Use tidy now\n",
      new: "## Use tidy today\n",
    },
    true,
  );
  expect([shown.removedAt(1), shown.isRewritten({ start: 1, end: 1 })]).toEqual([[], true]);
});

test("Given a paragraph that became an item of a list, with words marked, when the rendered diff is laid out, then the old paragraph shows before the new item", () => {
  const shown = renderedDiffOf(
    "@@ -1 +1 @@\n-one two three\n+- one two four\n",
    {
      old: "one two three\n",
      new: "- one two four\n",
    },
    true,
  );
  expect([
    shown.removedBeforeItem({ line: 1, column: 1 }),
    shown.isRewritten({ start: 1, end: 1 }),
  ]).toEqual([["one two three"], false]);
});

test("Given two paragraphs that became one, with words marked, when the rendered diff is laid out, then both old paragraphs show before the new one", () => {
  const shown = renderedDiffOf(
    "@@ -1,3 +1 @@\n-one two\n-\n-three four\n+one two three four\n",
    {
      old: "one two\n\nthree four\n",
      new: "one two three four\n",
    },
    true,
  );
  expect([shown.removedAt(1), shown.isRewritten({ start: 1, end: 1 })]).toEqual([
    ["one two\n\nthree four"],
    false,
  ]);
});

test("Given a removed paragraph before one that keeps its lines and gains a line, with words marked, when the rendered diff is laid out, then the removed paragraph shows before the new one, which isn't rewritten", () => {
  const shown = renderedDiffOf(
    "@@ -1,3 +1,2 @@\n-Keep this paragraph as it is.\n-\n Keep this paragraph as it is now.\n+And more.\n",
    {
      old: "Keep this paragraph as it is.\n\nKeep this paragraph as it is now.\n",
      new: "Keep this paragraph as it is now.\nAnd more.\n",
    },
    true,
  );
  expect([shown.removedAt(1), shown.isRewritten({ start: 1, end: 2 })]).toEqual([
    ["Keep this paragraph as it is."],
    false,
  ]);
});

test("Given a paragraph joined to the unchanged one before it that changed a word, with words marked, when the rendered diff is laid out, then the old paragraph shows before the new one, which isn't rewritten", () => {
  const shown = renderedDiffOf(
    "@@ -1,3 +1,2 @@\n Keep it.\n-\n-Run tidy on each file of the repository before each commit now.\n+Run tidy on each file of the repository before each commit today.\n",
    {
      old: "Keep it.\n\nRun tidy on each file of the repository before each commit now.\n",
      new: "Keep it.\nRun tidy on each file of the repository before each commit today.\n",
    },
    true,
  );
  expect([shown.removedAt(1), shown.isRewritten({ start: 1, end: 2 })]).toEqual([
    [after(2, "Run tidy on each file of the repository before each commit now.")],
    false,
  ]);
});

test("Given a paragraph split in two that changed a word of its first line, with words marked, when the rendered diff is laid out, then the old paragraph shows before the first new one, which isn't rewritten", () => {
  const shown = renderedDiffOf(
    "@@ -1,2 +1,3 @@\n-Install tidy with pip now, then set it up as its README says.\n+Install tidy with pipx now, then set it up as its README says.\n+\n Run it.\n",
    {
      old: "Install tidy with pip now, then set it up as its README says.\nRun it.\n",
      new: "Install tidy with pipx now, then set it up as its README says.\n\nRun it.\n",
    },
    true,
  );
  expect([shown.removedAt(1), shown.isRewritten({ start: 1, end: 1 })]).toEqual([
    ["Install tidy with pip now, then set it up as its README says.\nRun it."],
    false,
  ]);
});

test("Given a table whose cell changed a word, with words marked, when the rendered diff is laid out, then the old table shows before the new one", () => {
  const shown = renderedDiffOf(
    "@@ -1,3 +1,3 @@\n | Tool | Use |\n | ---- | --- |\n-| tidy | Trims spaces in each file |\n+| tidy | Trims tabs in each file |\n",
    {
      old: "| Tool | Use |\n| ---- | --- |\n| tidy | Trims spaces in each file |\n",
      new: "| Tool | Use |\n| ---- | --- |\n| tidy | Trims tabs in each file |\n",
    },
    true,
  );
  expect([shown.removedAt(1), shown.isRewritten({ start: 1, end: 3 })]).toEqual([
    ["| Tool | Use |\n| ---- | --- |\n| tidy | Trims spaces in each file |"],
    false,
  ]);
});

test("Given a code block whose line changed a word, with words marked, when the rendered diff is laid out, then the old code block shows before the new one", () => {
  const shown = renderedDiffOf(
    "@@ -1,3 +1,3 @@\n ```console\n-pip install tidy now\n+pipx install tidy now\n ```\n",
    {
      old: "```console\npip install tidy now\n```\n",
      new: "```console\npipx install tidy now\n```\n",
    },
    true,
  );
  expect([shown.removedAt(1), shown.isRewritten({ start: 1, end: 3 })]).toEqual([
    ["```console\npip install tidy now\n```"],
    false,
  ]);
});

test("Given a diagram whose line changed a word, with words marked, when the rendered diff is laid out, then the old diagram shows before the new one", () => {
  const shown = renderedDiffOf(
    "@@ -1,4 +1,4 @@\n ```mermaid\n flowchart LR\n-  read --> write\n+  read --> check\n ```\n",
    {
      old: "```mermaid\nflowchart LR\n  read --> write\n```\n",
      new: "```mermaid\nflowchart LR\n  read --> check\n```\n",
    },
    true,
  );
  expect([shown.removedAt(1), shown.isRewritten({ start: 1, end: 4 })]).toEqual([
    ["```mermaid\nflowchart LR\n  read --> write\n```"],
    false,
  ]);
});

test("Given a paragraph rewritten for the most part, with words marked, when the rendered diff is laid out, then the old paragraph shows before the new one", () => {
  const shown = renderedDiffOf(
    "@@ -1 +1 @@\n-aa bb cc dd\n+aa xx yy zz\n",
    {
      old: "aa bb cc dd\n",
      new: "aa xx yy zz\n",
    },
    true,
  );
  expect([shown.removedAt(1), shown.isRewritten({ start: 1, end: 1 })]).toEqual([
    ["aa bb cc dd"],
    false,
  ]);
});

test("Given two removed paragraphs in a row before the same block, when the rendered diff is laid out, then they show as one text, the blank line between them kept", () => {
  const diff = "@@ -1,5 +1 @@\n-a\n-\n-b\n-\n c\n";
  expect(renderedDiffOf(diff, { old: "a\n\nb\n\nc\n", new: "c\n" }, true).removedAt(1)).toEqual([
    "a\n\nb",
  ]);
});

test("Given a removed paragraph between two unchanged ones, when the rendered diff is laid out, then the paragraphs on each side of it break it from the removed ones before and after", () => {
  const diff = "@@ -1,5 +1 @@\n-a\n-\n b\n-\n-c\n";
  const shown = renderedDiffOf(diff, { old: "a\n\nb\n\nc\n", new: "b\n" }, true);
  expect([shown.removedAt(1), shown.removedAt(undefined)]).toEqual([["a"], [after(4, "c")]]);
});

test("Given a removed paragraph after the last block of the new side, when the rendered diff is laid out, then it shows after the last block, and its element comes last", () => {
  const shown = renderedDiffOf("@@ -1,3 +1 @@\n a\n-\n-b\n", { old: "a\n\nb\n", new: "a\n" }, true);
  expect([shown.removedAt(undefined), shown.elements]).toEqual([
    [after(2, "b")],
    [
      { side: "new", lines: { start: 1, end: 1 }, atFrom1: 1 },
      { side: "old", lines: { start: 3, end: 3 }, atFrom1: 3 },
    ],
  ]);
});

test("Given a removed item of a list nested deep enough to read alone as code, when the rendered diff is laid out, then its text loses the indent that its lines share", () => {
  const shown = renderedDiffOf(
    "@@ -1,2 +1 @@\n - a\n-    - b\n",
    {
      old: "- a\n    - b\n",
      new: "- a\n",
    },
    true,
  );
  expect(shown.removedAt(undefined)).toEqual([after(1, "- b")]);
});

test("Given an item removed from between two items of a list, when the rendered diff is laid out, then it shows before the item that follows it, not inside it before its paragraph", () => {
  const shown = renderedDiffOf(
    "@@ -1,3 +1,2 @@\n - a\n-- b\n - c\n",
    {
      old: "- a\n- b\n- c\n",
      new: "- a\n- c\n",
    },
    true,
  );
  expect([shown.removedBeforeItem({ line: 2, column: 1 }), shown.removedAt(2)]).toEqual([
    [after(1, "- b")],
    [],
  ]);
});

test("Given a removed item before an item whose own first line starts a nested list, when the rendered diff is laid out, then it shows before the outer item alone", () => {
  const shown = renderedDiffOf(
    "@@ -1,2 +1 @@\n-- b\n - - c\n",
    {
      old: "- b\n- - c\n",
      new: "- - c\n",
    },
    true,
  );
  expect([
    shown.removedBeforeItem({ line: 1, column: 1 }),
    shown.removedBeforeItem({ line: 1, column: 3 }),
  ]).toEqual([["- b"], []]);
});

test("Given a paragraph whose last line alone the diff changes, with no context and no word marked, when the rendered diff is laid out, then the old paragraph shows before the new one from its first line, which lies before the hunk", () => {
  const diff = "@@ -3 +3 @@\n-c\n+C\n";
  expect(renderedDiffOf(diff, { old: "a\nb\nc\n", new: "a\nb\nC\n" }, false).removedAt(1)).toEqual([
    "a\nb\nc",
  ]);
});

test("Given lines added above a paragraph whose line the diff changes after, with no word marked, when the rendered diff is laid out, then the old paragraph shows before the new one, its first line moved down by the lines added", () => {
  const diff = "@@ -0,0 +1,2 @@\n+w\n+\n@@ -4 +6 @@\n-q\n+Q\n";
  const shown = renderedDiffOf(diff, { old: "x\n\np\nq\n", new: "w\n\nx\n\np\nQ\n" }, false);
  expect(shown.removedAt(5)).toEqual([after(2, "p\nq")]);
});

test("Given a file added whole, when its rendered diff is laid out, then each block is added and none removed", () => {
  const shown = renderedDiffOf("@@ -0,0 +1 @@\n+a\n", { old: "", new: "a\n" }, true);
  expect([
    shown.isAdded({ start: 1, end: 1 }),
    shown.removedAt(1),
    shown.removedAt(undefined),
  ]).toEqual([true, [], []]);
});

const ELEMENTS = renderedDiffOf(DIFF, { old: OLD, new: NEW }, false).elements;

test("Given a line of a removed code block, when the element it lies beside is asked, then it's that line's element on the old side, counted from 1", () => {
  expect(elementFrom1OnDiff(ELEMENTS, { start: 10, end: 10, side: "old" })).toBe(6);
});

test("Given a line of the old side that no removed block holds, when the element it lies beside is asked, then it's the file's header, 0", () => {
  expect(elementFrom1OnDiff(ELEMENTS, { start: 3, end: 3, side: "old" })).toBe(0);
});

test("Given an added paragraph's line, when the element it lies beside is asked, then it's the new side's element, not the old side's of the same line", () => {
  expect(elementFrom1OnDiff(ELEMENTS, { start: 7, end: 7, side: "new" })).toBe(5);
});

test("Given a blank line of the new side, when the element it lies beside is asked, then it's the new side's last element before it", () => {
  expect(elementFrom1OnDiff(ELEMENTS, { start: 12, end: 12, side: "new" })).toBe(7);
});

test("Given a line of the new side above every element, when the element it lies beside is asked, then it's the new side's first element", () => {
  const { elements } = renderedDiffOf(
    "@@ -1 +1,3 @@\n-a\n+\n+\n+b\n",
    {
      old: "a\n",
      new: "\n\nb\n",
    },
    true,
  );
  expect(elementFrom1OnDiff(elements, { start: 1, end: 1, side: "new" })).toBe(2);
});

test("Given a file removed whole, when the element that a line of the new side lies beside is asked, then it's the file's header, 0", () => {
  const { elements } = renderedDiffOf("@@ -1 +0,0 @@\n-a\n", { old: "a\n", new: "" }, true);
  expect(elementFrom1OnDiff(elements, { start: 1, end: 1, side: "new" })).toBe(0);
});

test("Given no lines, as for the whole file, when the element it lies beside is asked, then it's the file's header, 0", () => {
  expect(elementFrom1OnDiff(ELEMENTS, undefined)).toBe(0);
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

test("Given a README whose paragraph and code changed, when the prose of its rendered diff is taken, then the removed paragraph comes before the new one, each other block once, in order down the page", () => {
  expect(proseOnDiff(DIFF, { old: OLD, new: NEW })).toEqual([
    { text: "tidy", words: "tidy", lineFrom1: 1, headingLevel: 1 },
    { text: "tidy trims spaces.", words: "tidy trims spaces.", lineFrom1: 3 },
    { text: "Installation", words: "Installation", lineFrom1: 5, headingLevel: 2 },
    { text: "Install tidy with pip:", words: "Install tidy with pip:", lineFrom1: 7 },
    { text: "Install tidy with pipx:", words: "Install tidy with pipx:", lineFrom1: 7 },
    { text: "Usage", words: "Usage", lineFrom1: 13, headingLevel: 2 },
  ]);
});

test("Given a file whose last paragraph was removed, when the prose of its rendered diff is taken, then the removed paragraph comes last", () => {
  const diff = "@@ -1,3 +1 @@\n It stays.\n-\n-It goes.\n";
  expect(proseOnDiff(diff, { old: "It stays.\n\nIt goes.\n", new: "It stays.\n" })).toEqual([
    { text: "It stays.", words: "It stays.", lineFrom1: 1 },
    { text: "It goes.", words: "It goes.", lineFrom1: 3 },
  ]);
});

const TABLE_DIFF = renderedDiffOf(
  "@@ -1,4 +1,4 @@\n | Tool | Use |\n | ---- | --- |\n | sort | Orders |\n-| tidy | Trims spaces |\n+| tidy | Trims tabs |\n",
  {
    old: "| Tool | Use |\n| ---- | --- |\n| sort | Orders |\n| tidy | Trims spaces |\n",
    new: "| Tool | Use |\n| ---- | --- |\n| sort | Orders |\n| tidy | Trims tabs |\n",
  },
  true,
).elements;

test("Given a table whose row changed, when its rendered diff's elements are listed, then each row of the old table comes before each row of the new one, each apart", () => {
  expect(TABLE_DIFF.map(({ side, atFrom1 }) => `${side} ${atFrom1}`)).toEqual([
    "old 1",
    "old 3",
    "old 4",
    "new 1",
    "new 3",
    "new 4",
  ]);
});

test("Given a line of a row on each side of a changed table, when the element it lies beside is asked, then it's that side's row", () => {
  expect([
    elementFrom1OnDiff(TABLE_DIFF, { start: 4, end: 4, side: "old" }),
    elementFrom1OnDiff(TABLE_DIFF, { start: 4, end: 4, side: "new" }),
  ]).toEqual([3, 6]);
});
