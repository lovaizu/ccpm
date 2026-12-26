import { expect, test } from "bun:test";
import { withProseTranslated } from "../../../../src/translation/proseInPlace";

test.each([
  [
    "a line of code with a comment at its end",
    "\tif (a[0] > 1) run(limit); // 上限まで(一度だけ)。\n\tstop();",
    [{ lineNumber: 1, prose: "上限まで(一度だけ)。", translation: "Up to the limit (once), $&." }],
    "\tif (a[0] > 1) run(limit); // Up to the limit (once), $&.\n\tstop();",
  ],
  [
    "a string with an escape",
    String.raw`"note": "\"開く\"を押します。",`,
    [
      {
        lineNumber: 1,
        prose: String.raw`\"開く\"を押します。`,
        translation: String.raw`Press \"Open\".`,
      },
    ],
    String.raw`"note": "Press \"Open\".",`,
  ],
  [
    "a line of several pieces of prose, one of them starting another",
    'labels: ["開く", "開く前に読む"], // 開く順',
    [
      { lineNumber: 1, prose: "開く", translation: "Open" },
      { lineNumber: 1, prose: "開く前に読む", translation: "Read before you open" },
      { lineNumber: 1, prose: "開く順", translation: "In the order they open" },
    ],
    'labels: ["Open", "Read before you open"], // In the order they open',
  ],
  [
    "a line that holds the same prose twice",
    'say("終わり"); // 終わり',
    [
      { lineNumber: 1, prose: "終わり", translation: "Done" },
      { lineNumber: 1, prose: "終わり", translation: "The end" },
    ],
    'say("Done"); // The end',
  ],
  [
    "strings that came with their key, quotes, and comma, the translations without them",
    '"id": "N8",\n"why": "A maintainer finds the place.",\n"Take each case."',
    [
      { lineNumber: 1, prose: '"id": "N8",', translation: "N8" },
      {
        lineNumber: 2,
        prose: '"why": "A maintainer finds the place.",',
        translation: "保守担当者が場所を見つけます。",
      },
      { lineNumber: 3, prose: '"Take each case."', translation: "各ケースを取り上げます。" },
    ],
    '"id": "N8",\n"why": "保守担当者が場所を見つけます。",\n"各ケースを取り上げます。"',
  ],
  [
    "a string that came with its indent, key, quotes, and comma, the translation with all but the indent",
    '  "why": "It keeps notes.",',
    [
      {
        lineNumber: 1,
        prose: '  "why": "It keeps notes.",',
        translation: '"why": "メモを残します。",',
      },
    ],
    '  "why": "メモを残します。",',
  ],
  [
    "comments that came with their marks, the translations with none, some, or all of them",
    "  /** It keeps notes. */\n * **Keep** each note.\n// - Press / to search.\n# It stops.",
    [
      { lineNumber: 1, prose: "  /** It keeps notes. */", translation: "メモを残します。" },
      { lineNumber: 2, prose: " * **Keep** each note.", translation: "**残す**のは各メモです。" },
      { lineNumber: 3, prose: "// - Press / to search.", translation: "- / を押すと検索します。" },
      { lineNumber: 4, prose: "# It stops.", translation: "# 止まります。" },
    ],
    "  /** メモを残します。 */\n * **残す**のは各メモです。\n// - / を押すと検索します。\n# 止まります。",
  ],
  [
    "docstrings that came with their quotes, the translations with none, or all of them",
    `"""Records spot's concept movie: spot's name\n    """Says "yes" once."""\n"""It stops."""`,
    [
      {
        lineNumber: 1,
        prose: `"""Records spot's concept movie: spot's name`,
        translation: "spot のコンセプト動画を録画します: spot の名前",
      },
      { lineNumber: 2, prose: `"""Says "yes" once."""`, translation: `一度 "yes" と言います。` },
      { lineNumber: 3, prose: `"""It stops."""`, translation: `"""「それ」は止まります。"""` },
    ],
    `"""spot のコンセプト動画を録画します: spot の名前\n    """一度 "yes" と言います。"""\n"""「それ」は止まります。"""`,
  ],
  [
    "a string that ends in code, the translation with that code before its own last mark",
    '`Previous thread (${count} above${unseen ? ", new answer" : ""})`,',
    [
      {
        lineNumber: 1,
        prose: 'Previous thread (${count} above${unseen ? ", new answer" : ""})',
        translation: '前のスレッド（上に ${count} 件${unseen ? "、新しい回答あり" : ""}）',
      },
    ],
    '`前のスレッド（上に ${count} 件${unseen ? "、新しい回答あり" : ""}）`,',
  ],
  [
    "a string that came with its quotes, the translation without them but with quotes of its own inside",
    String.raw`"Press \"Open\" or \"Close\"."`,
    [
      {
        lineNumber: 1,
        prose: String.raw`"Press \"Open\" or \"Close\"."`,
        translation: String.raw`次の"開く"か\"閉じる\"を押します。`,
      },
    ],
    String.raw`"次の\"開く\"か\"閉じる\"を押します。"`,
  ],
])(
  "Given %s, when the translations of its prose are put in, then each reads in the prose's place, the rest as written",
  (_, run, translations, translated) => {
    expect(withProseTranslated(run, translations)).toEqual({ shown: translated, isWhole: true });
  },
);

test("Given a run with nothing to translate, when no translation is put in, then it reads as written, whole", () => {
  const run = "const limit = 3;\nrun(limit);";
  expect(withProseTranslated(run, [])).toEqual({ shown: run, isWhole: true });
});

test.each([
  [
    "prose that its line doesn't hold",
    "// 一行目です。\n// 二行目です。",
    { lineNumber: 2, prose: "2行目です。", translation: "It's line two." },
  ],
  [
    "prose that its line holds in more places than it names",
    "// 一行目です。\nopen(file); // open",
    { lineNumber: 2, prose: "open", translation: "Opens it." },
  ],
  [
    "a line break",
    "// 一行目です。\n// 改行です。",
    { lineNumber: 2, prose: "改行です。", translation: "It\nbreaks." },
  ],
  [
    "no value that the code fills in",
    '// 一行目です。\ncount === 1 ? "1 unresolved thread" : `${count} unresolved threads`',
    {
      lineNumber: 2,
      prose: 'count === 1 ? "1 unresolved thread" : `${count} unresolved threads`',
      translation: "未解決のスレッドは1件",
    },
  ],
  [
    "a line past the run's last",
    "// 一行目です。\n// 後です。",
    { lineNumber: 3, prose: "後です。", translation: "It's after." },
  ],
  [
    "a line before the run's first",
    "// 一行目です。\n// 前です。",
    { lineNumber: 0, prose: "前です。", translation: "It's before." },
  ],
])(
  "Given a run of a file's source, when one of its translations comes with %s, then its line alone stays as written, and the run isn't whole",
  (_, run, unplaced) => {
    expect(
      withProseTranslated(run, [
        unplaced,
        { lineNumber: 1, prose: "一行目です。", translation: "It's line one." },
      ]),
    ).toEqual({ shown: run.replace("一行目です。", "It's line one."), isWhole: false });
  },
);
