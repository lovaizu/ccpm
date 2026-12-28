import "../browser";
import { expect, test } from "bun:test";
import * as v from "valibot";
import en from "../../../../src/i18n/en";
import ja from "../../../../src/i18n/ja";

function namingWords(words: object, under = ""): Array<[string, (...args: unknown[]) => unknown]> {
  return Object.entries(words).flatMap(([key, value]: [string, unknown]) =>
    v.is(v.function(), value)
      ? [[`${under}${key}`, value]]
      : typeof value === "object" && value !== null
        ? namingWords(value, `${under}${key}.`)
        : [],
  );
}

const ARGS = [7, 9, true] as const;

test.each([
  ...namingWords(en).map(([path, word]) => ["English", path, word] as const),
  ...namingWords(ja).map(([path, word]) => ["Japanese", path, word] as const),
])(
  "Given the %s word %s, when it names what it's given, then it gives text that holds each number given",
  (_language, _path, word) => {
    const text = word(...ARGS);
    expect([typeof text, String(text).includes("7")]).toEqual(["string", true]);
  },
);

test("Given one unresolved thread and several, when the file tree names them, then it says 1 thread, and the count with threads", () => {
  expect([en.files.threads(1), en.files.threads(3)]).toEqual([
    "1 unresolved thread",
    "3 unresolved threads",
  ]);
});

test("Given a footnote referred to once and again, when the link back is named, then the second reference's number follows", () => {
  expect([
    en.markdown.backToReference(2, 0),
    en.markdown.backToReference(2, 3),
    ja.markdown.backToReference(2, 0),
    ja.markdown.backToReference(2, 3),
  ]).toEqual(["Back to reference 2", "Back to reference 2-3", "参照 2 に戻る", "参照 2-3 に戻る"]);
});

test("Given the context near full and not, when it's named, then near full adds that it's time to compact", () => {
  expect([
    en.context.said("1,000", 50, false),
    en.context.said("9,000", 90, true),
    ja.context.said("1,000", 50, false),
    ja.context.said("9,000", 90, true),
  ]).toEqual([
    "1,000 tokens, 50% of the context window",
    "9,000 tokens, 90% of the context window, time to compact",
    "1,000 トークン、コンテキストウィンドウの 50%",
    "9,000 トークン、コンテキストウィンドウの 90%。そろそろ圧縮してください",
  ]);
});

test("Given one thread and several on a file, when the question that deletes them is named, then it says 1 thread, and the count with threads", () => {
  expect([en.lane.askTitle(1), en.lane.askTitle(4)]).toEqual([
    "Delete 1 thread?",
    "Delete 4 threads?",
  ]);
});

test("Given threads beyond an arrow with a new answer and without, when the arrow is named, then a new answer adds that one lies that way", () => {
  expect([
    en.lane.above(2, false),
    en.lane.above(2, true),
    en.lane.below(3, false),
    en.lane.below(3, true),
    ja.lane.above(2, false),
    ja.lane.above(2, true),
    ja.lane.below(3, false),
    ja.lane.below(3, true),
  ]).toEqual([
    "Previous thread (2 above)",
    "Previous thread (2 above, new answer)",
    "Next thread (3 below)",
    "Next thread (3 below, new answer)",
    "前のスレッド（上に 2 件）",
    "前のスレッド（上に 2 件、新しい回答あり）",
    "次のスレッド（下に 3 件）",
    "次のスレッド（下に 3 件、新しい回答あり）",
  ]);
});

test("Given words to turn to in Latin letters and in Japanese, when the Japanese buttons are named, then only the Latin ones are set off by spaces", () => {
  expect([
    ja.header.model("セッション", "Opus"),
    ja.header.model("Haiku", "セッション"),
    ja.header.language("日本語", "English"),
    ja.header.scheme("ライト", "ダーク"),
  ]).toEqual([
    "ワーカーのモデル: セッション（クリックで Opus に切り替え）",
    "ワーカーのモデル: Haiku（クリックでセッションに切り替え）",
    "言語: 日本語（クリックで English に切り替え）",
    "配色: ライト（クリックでダークに切り替え）",
  ]);
});

function textsOf(words: object): string[] {
  return Object.values(words).flatMap((value: unknown) =>
    typeof value === "string"
      ? [value]
      : typeof value === "object" && value !== null
        ? textsOf(value)
        : [],
  );
}

const JAPANESE = String.raw`[\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Han}]`;
const LATIN = "[A-Za-z0-9]";
const WRONGLY_SPACED = new RegExp(
  `${JAPANESE}${LATIN}|${LATIN}${JAPANESE}|${JAPANESE} +${JAPANESE}`,
  "u",
);

test("Given the Japanese words that take nothing, when they're read, then a space sets off each Latin word or number from the Japanese beside it, and none comes between two Japanese words", () => {
  expect(textsOf(ja).filter((text) => WRONGLY_SPACED.test(text))).toEqual([]);
});
