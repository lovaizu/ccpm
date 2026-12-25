import "../../browser";
import { expect, test } from "bun:test";
import { joinedSource } from "../../../../../src/features/sheet/wrappedProse";

const textsOf = (path: string, lines: string[]) => joinedSource(path, lines).texts;

test("Given a Markdown file, when its source is joined, then the lines of a paragraph, a list item, or a quote are one, and those of a table, a fence, or after a hard break stay apart", () => {
  const lines = [
    "It keeps each",
    "note you write.",
    "- One item",
    "  goes on.",
    "- Another item",
    "",
    "> [!NOTE]",
    "> A quote",
    "> goes on.",
    "",
    "A hard break  ",
    "ends here.",
    "",
    "| A | B |",
    "| - | - |",
    "",
    "```",
    "one two",
    "three",
    "```",
  ];
  expect(textsOf("README.md", lines)).toEqual([
    "It keeps each note you write.",
    "- One item goes on.",
    "- Another item",
    "",
    "> [!NOTE]",
    "> A quote goes on.",
    ...lines.slice(9),
  ]);
});

test("Given a plain-text file in Japanese, when its source is joined, then no space parts the lines of a paragraph", () => {
  expect(textsOf("NOTES", ["一行目と", "二行目です。"])).toEqual(["一行目と二行目です。"]);
});

test("Given a code file, when its source is joined, then only comment lines in a row with one indent and one mark are one, and a tag, a directive, or a star outside a comment stays apart", () => {
  const lines = [
    "/**",
    " * Keeps each",
    " * note.",
    " *",
    " * @param note what",
    " * to keep",
    " */",
    "  // Runs until",
    "  // it ends.",
    "  // eslint-disable-next-line no-loop",
    "  // Then stops.",
    "// At another indent.",
    "run();",
    "const area = width",
    "  * height",
    "  * depth;",
  ];
  expect(textsOf("src/a.ts", lines)).toEqual([
    "/**",
    " * Keeps each note.",
    " *",
    " * @param note what to keep",
    " */",
    "  // Runs until it ends.",
    ...lines.slice(9),
  ]);
});

test("Given lines that each end a sentence, some with a quote or a bracket after it, when the source is joined, then they stay apart", () => {
  const lines = ["Given true.", "Is it (so?)", "It says 「はい。」", "それは！", "Then it holds."];
  expect(textsOf("NOTES", lines)).toEqual(lines);
});

test("Given a Python file, when its source is joined, then the lines of a paragraph in a string of three quotes are one, and those of an indented example or a script stay apart", () => {
  const lines = [
    "def run():",
    '    """Runs until',
    "    it ends.",
    "",
    "        run one",
    "        run two",
    "",
    "    Then it",
    '    stops."""',
    "    # Waits for",
    "    # the end.",
    'SCRIPT = """#!/bin/sh',
    "exit 1",
    'exit 2"""',
  ];
  expect(textsOf("run.py", lines)).toEqual([
    "def run():",
    '    """Runs until it ends.',
    ...lines.slice(3, 7),
    '    Then it stops."""',
    "    # Waits for the end.",
    ...lines.slice(11),
  ]);
});

test("Given a JSON file, when its source is joined, then its lines stay apart", () => {
  const lines = ["// One", "// two", "{}"];
  expect(textsOf("tsconfig.json", lines)).toEqual(lines);
});

test("Given a joined comment, when its translation comes, then it lies over the comment's lines by their widths, each with its mark, and no word, code span, or link is cut", () => {
  const { laidOverLines } = joinedSource("src/a.ts", [
    "  // It reads the whole file at",
    "  // once, then shows every one of",
    "  // its many parts by way of a link here.",
    "run();",
  ]);
  expect(
    laidOverLines([
      "  // ファイル全体を一度に読み、`git show HEAD` の各部分を、[ここ](https://a.example/b)に示します。",
      "run();",
    ]),
  ).toEqual([
    "  // ファイル全体を一度に読み、",
    "  // `git show HEAD` の各部分を、",
    "  // [ここ](https://a.example/b)に示します。",
    "run();",
  ]);
});

test("Given a joined comment, when its translation comes in Japanese, then no word of it parts over two lines", () => {
  const { laidOverLines } = joinedSource("a.sh", ["# The plugin can no", "# longer read files."]);
  expect(laidOverLines(["# このプラグインはファイルを読めません。"])).toEqual([
    "# このプラグインは",
    "# ファイルを読めません。",
  ]);
});

test("Given a joined docstring, when its translation comes, then its quotes stay on their own lines", () => {
  const { laidOverLines } = joinedSource("run.py", ['"""一行目の説明と', '二行目の説明です。"""']);
  expect(laidOverLines(['"""It tells the first and the second."""'])).toEqual([
    '"""It tells the',
    'first and the second."""',
  ]);
});

test("Given a translation with fewer places to cut than its lines, when it's laid over them, then the last lines hold their mark alone", () => {
  const { laidOverLines } = joinedSource("a.sh", ["# 一行目と", "# 二行目と", "# 三行目です。"]);
  expect(laidOverLines(["# Three lines"])).toEqual(["# Three", "# lines", "#"]);
});

test.each([
  ["stays as written", "- One   item goes on."],
  ["lacks the lines' mark", "一つの項目が続きます。"],
])(
  "Given joined lines whose translation %s, when it's laid over them, then they show exactly as the file holds them",
  (_, shown) => {
    const lines = ["- One   item ", "  goes on."];
    expect(joinedSource("README.md", lines).laidOverLines([shown])).toEqual(lines);
  },
);
