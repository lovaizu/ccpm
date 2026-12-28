import "../../../browser";
import { expect, test } from "bun:test";
import type { PhrasingContent, Text } from "mdast";
import type { Change } from "../../../../../../src/elements/markdownView/rendered";
import { leavesShownIn } from "../../../../../../src/features/sheet/element";
import { markedWordsOf } from "../../../../../../src/features/kinds/markdown/markedWords";

const sideOf = (text: string) => {
  const [block] = leavesShownIn(text);
  if (block?.type !== "paragraph") throw new Error(`no paragraph first in ${text}`);
  return { block, fileText: text };
};

const words = (value: string): Text => ({ type: "text", value });
const added = (...children: PhrasingContent[]): Change => ({
  type: "change",
  change: "added",
  children,
});
const addedApart = (...children: PhrasingContent[]): Change => ({
  ...added(...children),
  apartFromRemoved: true,
});
const removed = (...children: PhrasingContent[]): Change => ({
  type: "change",
  change: "removed",
  children,
});

test("Given a paragraph with one word replaced, when its words are marked, then the old word shows removed and the new one added where it stood", () => {
  expect(
    markedWordsOf(sideOf("Install tidy with pip now.\n"), sideOf("Install tidy with pipx now.\n")),
  ).toMatchObject([
    words("Install tidy with "),
    removed(words("pip")),
    addedApart(words("pipx")),
    words(" now."),
  ]);
});

test("Given Japanese text with one word replaced, when its words are marked, then the word alone shows removed and added, not the sentence or single characters", () => {
  expect(
    markedWordsOf(
      sideOf("設定ファイルを読み込みます。\n"),
      sideOf("設定ファイルを書き込みます。\n"),
    ),
  ).toMatchObject([
    words("設定ファイルを"),
    removed(words("読み込み")),
    added(words("書き込み")),
    words("ます。"),
  ]);
});

test("Given English text with one word replaced, when its words are marked, then the new word stands apart from the old one, so that the two don't read as one word", () => {
  expect(markedWordsOf(sideOf("Read every guide.\n"), sideOf("Read each guide.\n"))).toMatchObject([
    words("Read "),
    removed(words("every")),
    addedApart(words("each")),
    words(" guide."),
  ]);
});

test("Given Japanese text with one word replaced, when its words are marked, then the new word stands right after the old one, as Japanese puts no space between its words", () => {
  expect(
    markedWordsOf(
      sideOf("設定ファイルを読み込みます。\n"),
      sideOf("設定ファイルを書き込みます。\n"),
    )?.[2],
  ).toEqual(added(words("書き込み")));
});

test("Given a paragraph whose inline code changed, when its words are marked, then the old code shows removed and the new code added, each whole", () => {
  expect(markedWordsOf(sideOf("Run `make` now.\n"), sideOf("Run `just` now.\n"))).toMatchObject([
    words("Run "),
    removed({ type: "inlineCode", value: "make" }),
    addedApart({ type: "inlineCode", value: "just" }),
    words(" now."),
  ]);
});

test("Given a paragraph whose inline code and a word after it are added, when its words are marked, then the word stands right after the code, as no removed word lies between them", () => {
  expect<unknown>(
    markedWordsOf(sideOf("Run it now.\n"), sideOf("Run it `make` first now.\n"))?.[2],
  ).toEqual(added(words(" first ")));
});

test("Given a paragraph whose inline code stays and a word changed, when its words are marked, then the code shows unmarked", () => {
  expect(markedWordsOf(sideOf("Run `make` now.\n"), sideOf("Run `make` later.\n"))).toMatchObject([
    words("Run "),
    { type: "inlineCode", value: "make" },
    words(" "),
    removed(words("now")),
    added(words("later")),
    words("."),
  ]);
});

test("Given a paragraph whose inline code and a word after it are removed, when its words are marked, then both show removed together where they stood", () => {
  expect(
    markedWordsOf(sideOf("Run `make` first and go on.\n"), sideOf("Run first and go on.\n")),
  ).toMatchObject([
    words("Run "),
    removed({ type: "inlineCode", value: "make" }, words(" ")),
    words("first and go on."),
  ]);
});

test("Given a paragraph whose emphasized word changed, when its words are marked, then the marks lie inside the emphasis", () => {
  expect(
    markedWordsOf(sideOf("Read *the old guide* first.\n"), sideOf("Read *the new guide* first.\n")),
  ).toMatchObject([
    words("Read "),
    {
      type: "emphasis",
      children: [words("the "), removed(words("old")), added(words("new")), words(" guide")],
    },
    words(" first."),
  ]);
});

test("Given a paragraph whose last word is removed, when its words are marked, then the word shows removed after the rest", () => {
  expect(markedWordsOf(sideOf("one two three four\n"), sideOf("one two three\n"))).toMatchObject([
    words("one two three"),
    removed(words(" four")),
  ]);
});

test("Given a paragraph with a word added, when its words are marked, then the word shows added and nothing removed", () => {
  expect(markedWordsOf(sideOf("one two three\n"), sideOf("one two three four\n"))).toMatchObject([
    words("one two three "),
    added(words("four")),
  ]);
});

test("Given a paragraph whose link changed its target alone, when its words are marked, then there are none to mark, as no word changed", () => {
  expect(
    markedWordsOf(sideOf("See [the guide](a.md).\n"), sideOf("See [the guide](b.md).\n")),
  ).toBeUndefined();
});

test("Given a paragraph that keeps half of its words, when its words are marked, then they're marked", () => {
  expect(markedWordsOf(sideOf("aa bb cc dd\n"), sideOf("aa bb xx yy\n"))).toMatchObject([
    words("aa bb "),
    removed(words("cc dd")),
    added(words("xx yy")),
  ]);
});

test("Given a paragraph that keeps 4 of its 9 visible characters, just under half, when its words are marked, then there are none, as it reads better as two copies", () => {
  expect(markedWordsOf(sideOf("aa bb cc ddd\n"), sideOf("aa bb xx yyy\n"))).toBeUndefined();
});

test("Given a paragraph that keeps 5 of its 9 visible characters, just over half, when its words are marked, then they're marked", () => {
  expect(markedWordsOf(sideOf("aaa bb cc dd\n"), sideOf("aaa bb xx yy\n"))).toMatchObject([
    words("aaa bb "),
    removed(words("cc dd")),
    added(words("xx yy")),
  ]);
});
