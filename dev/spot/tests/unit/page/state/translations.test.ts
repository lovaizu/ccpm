import { asked, bodiesAsked, commandIdAt, notices, reply, replyTimes, settle } from "../browser";
import { afterEach, expect, test } from "bun:test";
import { createMemo, createRoot, flush } from "solid-js";
import * as v from "valibot";
import { setLanguage } from "../../../../src/i18n/language";
import { open, settle as settleResult } from "../../../../src/state/commands";
import { translationOf, translatorOf } from "../../../../src/state/translations";
import recorded from "../../hooks/recorded/claude-code-2.1.353.json";

// What the browser keeps for the page goes with each case, as a case that reads a block kept
// before says so.
afterEach(() => localStorage.clear());

// The module anew, as each page loads it.
async function translationsAnew(page: string) {
  return v.parse(
    v.object({ translationOf: v.function() }),
    await import(`../../../../src/state/translations.ts?${page}`),
  );
}

function inLanguage(name: "en" | "ja"): void {
  setLanguage(name);
  flush();
}

function answerEach(first: number, end: number): void {
  for (let index = first; index < end; index += 1) {
    settleResult(commandIdAt(index), { text: `Block ${index + 1}` });
  }
}

async function read(sources: string[]): Promise<unknown[]> {
  open();
  replyTimes("POST /api/commands, tree", sources.length);
  for (const source of sources) translationOf(source, "markdown");
  await settle();
  return bodiesAsked();
}

test("Given a block of prose read for the first time, when its translation comes, then the page asked for it into the language in use, and the block then reads in it, tracked", async () => {
  inLanguage("en");
  const [shown, dispose] = createRoot((dispose) => [
    createMemo(() => translationOf("このファイルは**開いてすぐ**読めます。", "markdown")),
    dispose,
  ]);
  flush();
  const before = shown();
  const params = await read(["このファイルは**開いてすぐ**読めます。"]);
  settleResult(commandIdAt(0), { text: "This file reads **as soon as it opens**." });
  await settle();
  flush();
  expect([before, params, shown()]).toEqual([
    undefined,
    [
      {
        command: "translate",
        params: {
          text: "このファイルは**開いてすぐ**読めます。",
          language: "en",
          form: "markdown",
        },
      },
    ],
    "This file reads **as soon as it opens**.",
  ]);
  dispose();
});

test("Given a block whose translation the page asked for, when the block is read again, then the page asks for it no more", async () => {
  inLanguage("en");
  await read(["一度だけ訳します。"]);
  settleResult(commandIdAt(0), { text: "It's translated once." });
  await settle();
  asked.length = 0;
  await settle();
  expect([translationOf("一度だけ訳します。", "markdown"), asked]).toEqual([
    "It's translated once.",
    [],
  ]);
});

test("Given a block translated into English, when the page shows Japanese, then the page asks for it into Japanese", async () => {
  inLanguage("en");
  await read(["Read it in both."]);
  settleResult(commandIdAt(0), { text: "Read it in both." });
  asked.length = 0;
  inLanguage("ja");
  const params = await read(["Read it in both."]);
  settleResult(commandIdAt(1), { text: "両方で読みます。" });
  await settle();
  expect([params, translationOf("Read it in both.", "markdown")]).toEqual([
    [
      {
        command: "translate",
        params: { text: "Read it in both.", language: "ja", form: "markdown" },
      },
    ],
    "両方で読みます。",
  ]);
  inLanguage("en");
});

test("Given a block translated as a block of Markdown, when the same text is read as a paragraph of plain text, then the page asks for it as plain text", async () => {
  inLanguage("en");
  await read(["同じ文です。"]);
  settleResult(commandIdAt(0), { text: "The same sentence." });
  await settle();
  asked.length = 0;
  open();
  reply("POST /api/commands, tree");
  const before = translationOf("同じ文です。", "text");
  await settle();
  const params = bodiesAsked();
  settleResult(commandIdAt(1), { text: "The same sentence, as plain text." });
  await settle();
  expect([before, params, translationOf("同じ文です。", "text")]).toEqual([
    undefined,
    [{ command: "translate", params: { text: "同じ文です。", language: "en", form: "text" } }],
    "The same sentence, as plain text.",
  ]);
});

test("Given 9 blocks read at once, when the page asks for them, then 8 go first, and the 9th once one of them has come", async () => {
  inLanguage("en");
  const sources = Array.from({ length: 9 }, (_, index) => `ブロック ${index + 1}`);
  const first = (await read(sources)).length;
  asked.length = 0;
  answerEach(0, 1);
  await settle();
  const then = bodiesAsked();
  answerEach(1, 9);
  await settle();
  expect([first, then, translationOf("ブロック 9", "markdown")]).toEqual([
    8,
    [{ command: "translate", params: { text: "ブロック 9", language: "en", form: "markdown" } }],
    "Block 9",
  ]);
});

test("Given two blocks whose translation fails for one reason, when their refusals come, then each block stays as written, and the user is told why once", async () => {
  inLanguage("en");
  const before = (await notices()).length;
  await read(["失敗します。", "これも失敗します。"]);
  settleResult(commandIdAt(0), { error: "spot: Haiku didn't translate the block: aborted" });
  settleResult(commandIdAt(1), { error: "spot: Haiku didn't translate the block: aborted" });
  await settle();
  expect([
    translationOf("失敗します。", "markdown"),
    translationOf("これも失敗します。", "markdown"),
    (await notices()).slice(before),
  ]).toEqual([
    undefined,
    undefined,
    [{ type: "error", title: "spot: Haiku didn't translate the block: aborted" }],
  ]);
});

test("Given a result with no text, when it comes, then the block stays as written, and the user is told that the text is left out", async () => {
  inLanguage("en");
  await read(["結果に訳がありません。"]);
  settleResult(commandIdAt(0), { submitted: true });
  await settle();
  expect([translationOf("結果に訳がありません。", "markdown"), (await notices()).at(-1)]).toEqual([
    undefined,
    { type: "error", title: 'spot: the translate result\'s "text" must be text, not left out' },
  ]);
});

test("Given prose in the language in use, when the page asks how to read it, then it reads as written, and no block of it goes to Haiku", async () => {
  inLanguage("en");
  const translator = translatorOf(["Read it as written.", "Usage"], "markdown");
  await settle();
  expect([translator, asked]).toEqual([undefined, []]);
});

test("Given prose in the other language, when the page asks how to read it, then each block reads in the translation that Haiku gives into the language in use, in the form that the page names", async () => {
  inLanguage("ja");
  open();
  reply("POST /api/commands, tree");
  const translator = translatorOf(["Read it in Japanese."], "text");
  translator?.("Read it in Japanese.");
  await settle();
  const params = bodiesAsked();
  settleResult(commandIdAt(0), { text: "日本語で読みます。" });
  await settle();
  expect([params, translator?.("Read it in Japanese.")]).toEqual([
    [
      {
        command: "translate",
        params: { text: "Read it in Japanese.", language: "ja", form: "text" },
      },
    ],
    "日本語で読みます。",
  ]);
  inLanguage("en");
});

test("Given prose with no letter, when the page asks how to read it, then it reads as written", () => {
  inLanguage("en");
  expect(translatorOf(["123"], "markdown")).toBeUndefined();
});

test("Given a block translated on a page before, when a page opened again reads it, then it reads in its translation at once, and the page asks for it no more", async () => {
  inLanguage("en");
  const before = await translationsAnew("before");
  open();
  reply("POST /api/commands, tree");
  before.translationOf("前のページで訳しました。", "markdown");
  await settle();
  settleResult(commandIdAt(0), { text: "It was translated on the page before." });
  await settle();
  asked.length = 0;
  const shown = translationOf("前のページで訳しました。", "markdown");
  await settle();
  expect([shown, asked]).toEqual(["It was translated on the page before.", []]);
});

test("Given the browser's room for the page full, when a translation comes, then the page forgets the translations it kept before, keeps the new one, and leaves what another page of its address keeps", async () => {
  inLanguage("en");
  localStorage.setItem("another page", "its own");
  await read(["先に訳しました。"]);
  settleResult(commandIdAt(0), { text: "It was translated first." });
  await settle();
  // happy-dom keeps whatever it's given, where the HTML standard has the browser refuse a value
  // past its room with QuotaExceededError
  // (https://html.spec.whatwg.org/multipage/webstorage.html#dom-storage-setitem), so the case puts
  // the refusal back for the next value.
  const room = localStorage;
  let refused = false;
  const full = new Proxy(room, {
    get(target, name) {
      if (name !== "setItem" || refused) {
        const value: unknown = Reflect.get(target, name);
        return v.is(v.function(), value) ? value.bind(target) : value;
      }
      return () => {
        refused = true;
        throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
      };
    },
  });
  Object.defineProperty(globalThis, "localStorage", { value: full, configurable: true });
  asked.length = 0;
  await read(["後で訳しました。"]);
  settleResult(commandIdAt(1), { text: "It was translated later." });
  await settle();
  Object.defineProperty(globalThis, "localStorage", { value: room, configurable: true });
  const again = await translationsAnew("full");
  reply("POST /api/commands, tree");
  const shown = [
    again.translationOf("先に訳しました。", "markdown"),
    again.translationOf("後で訳しました。", "markdown"),
  ];
  await settle();
  settleResult(commandIdAt(2), { text: "It was translated first." });
  await settle();
  expect([...shown, localStorage.getItem("another page")]).toEqual([
    undefined,
    "It was translated later.",
    "its own",
  ]);
});

// Each case reads a run of its own, as the page asks for a run once.
async function readRun(run: string): Promise<void> {
  inLanguage("en");
  open();
  reply("POST /api/commands, tree");
  translationOf(run, "source");
  await settle();
}

const keptOf = (run: string) => localStorage.getItem(`spot.translation:en\nsource\n${run}`);

test("Given a run of a file's source, when the translation of one of its lines comes, then that line reads in it, each other line as written, and the browser keeps the run so", async () => {
  const run = '{\n  "note": "読めます。"\n}';
  await readRun(run);
  settleResult(commandIdAt(0), { lines: [{ number: 2, text: '  "note": "It reads."' }] });
  await settle();
  expect([translationOf(run, "source"), keptOf(run)]).toEqual([
    '{\n  "note": "It reads."\n}',
    '{\n  "note": "It reads."\n}',
  ]);
});

test("Given a run of a file's source with nothing to translate, when its translation comes with no line, then the run reads as written, and the browser keeps it, so that it isn't sent again", async () => {
  const run = "const limit = 3;\nrun(limit);";
  await readRun(run);
  settleResult(commandIdAt(0), { lines: [] });
  await settle();
  expect([translationOf(run, "source"), keptOf(run)]).toEqual([run, run]);
});

// The words are Haiku's as recorded for the run whole; the case gives each line its number, and
// leaves off the spaces that start it.
test("Given a run of a JSON file's source, when the translation of its lines comes without the spaces that start them, then each line reads in it with the spaces that start its line of the run", async () => {
  const run = [
    "     {",
    '      "id": "N1",',
    '      "about": "Module opening",',
    '      "what": "Does each module say, where the maintainer first meets it, the one thing it alone decides?",',
    '      "why": "A maintainer with one behavior to change finds the one module to open from what the modules say at their top, without reading a body, and changes the code in that one place.",',
  ].join("\n");
  const words =
    recorded.calls["model.complete, a run of JSON in English into Japanese"].result.text.split(
      "\n",
    );
  inLanguage("ja");
  open();
  reply("POST /api/commands, tree");
  translationOf(run, "source");
  await settle();
  settleResult(commandIdAt(0), {
    lines: [3, 4, 5].map((number) => ({ number, text: words[number - 1]?.trimStart() })),
  });
  await settle();
  expect(translationOf(run, "source")).toBe(
    [
      "     {",
      '      "id": "N1",',
      '      "about": "モジュールの冒頭",',
      '      "what": "各モジュールは、保守担当者が最初に目にする箇所で、そのモジュールだけが決める一つのことを何と述べているか？",',
      '      "why": "一つの振る舞いを変更したい保守担当者は、本体を読まずに、モジュール冒頭の記述から開くべき一つのモジュールを見つけ、そのたった一か所でコードを変更できる。",',
    ].join("\n"),
  );
});

test.each([
  [
    "a line past its last",
    '{\n  "about": "後です。"\n}',
    [{ number: 4, text: "It's after." }],
    "spot: a translation of 3 lines names line 4, outside them, so those lines show as written",
  ],
  [
    "a line before its first",
    '{\n  "about": "前です。"\n}',
    [{ number: 0, text: "It's before." }],
    "spot: a translation of 3 lines names line 0, outside them, so those lines show as written",
  ],
  [
    "one line twice",
    '{\n  "about": "二度です。"\n}',
    [
      { number: 2, text: '"about": "It\'s twice."' },
      { number: 2, text: '"about": "Twice."' },
    ],
    "spot: a translation of 3 lines names line 2 twice, so those lines show as written",
  ],
  [
    "a line with no number",
    '{\n  "about": "番号なしです。"\n}',
    [{ text: "It has none." }],
    'spot: the translate result\'s "lines" must be a list of objects of a "number" and the text "text", not left out at 0.number',
  ],
])(
  "Given a run of a file's source, when its translation names %s, then the run stays as written, the browser keeps nothing, and the user is told why",
  async (_, run, lines, why) => {
    await readRun(run);
    const before = (await notices()).length;
    settleResult(commandIdAt(0), { lines });
    await settle();
    expect([translationOf(run, "source"), keptOf(run), (await notices()).slice(before)]).toEqual([
      undefined,
      null,
      [{ type: "error", title: why }],
    ]);
  },
);
