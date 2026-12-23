import { asked, bodiesAsked, commandIdAt, notices, reply, replyTimes, settle } from "../browser";
import { afterEach, expect, test } from "bun:test";
import { createMemo, createRoot, flush } from "solid-js";
import * as v from "valibot";
import { setLanguage } from "../../../../src/i18n/language";
import { open, settle as settleResult } from "../../../../src/state/commands";
import { translationOf, translatorOf } from "../../../../src/state/translations";
import { translatedOf } from "../../../../../../plugins/spot/hooks/translate";
import recorded from "../../hooks/recorded/claude-code-2.1.356.json";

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

test("Given a block translated as a block of Markdown, when the same text is read as a run of a file's source, then the page asks for it as source", async () => {
  inLanguage("en");
  await read(["同じ文です。"]);
  settleResult(commandIdAt(0), { text: "The same sentence." });
  await settle();
  asked.length = 0;
  open();
  reply("POST /api/commands, tree");
  const before = translationOf("同じ文です。", "source");
  await settle();
  const params = bodiesAsked();
  settleResult(commandIdAt(1), {
    translations: [
      { lineNumber: 1, prose: "同じ文です。", translation: "The same sentence, as source." },
    ],
  });
  await settle();
  expect([before, params, translationOf("同じ文です。", "source")]).toEqual([
    undefined,
    [{ command: "translate", params: { text: "同じ文です。", language: "en", form: "source" } }],
    "The same sentence, as source.",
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
  const translator = translatorOf(["Read it as written.", "Usage"]);
  await settle();
  expect([translator, asked]).toEqual([undefined, []]);
});

test("Given prose in the other language, when the page asks how to read it, then each block reads in the translation that Haiku gives into the language in use, as a block of Markdown", async () => {
  inLanguage("ja");
  open();
  reply("POST /api/commands, tree");
  const translator = translatorOf(["Read it in Japanese."]);
  translator?.("Read it in Japanese.");
  await settle();
  const params = bodiesAsked();
  settleResult(commandIdAt(0), { text: "日本語で読みます。" });
  await settle();
  expect([params, translator?.("Read it in Japanese.")]).toEqual([
    [
      {
        command: "translate",
        params: { text: "Read it in Japanese.", language: "ja", form: "markdown" },
      },
    ],
    "日本語で読みます。",
  ]);
  inLanguage("en");
});

test("Given prose with no letter, when the page asks how to read it, then it reads as written", () => {
  inLanguage("en");
  expect(translatorOf(["123"])).toBeUndefined();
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
async function readRun(run: string, to: "en" | "ja" = "en"): Promise<void> {
  inLanguage(to);
  open();
  reply("POST /api/commands, tree");
  translationOf(run, "source");
  await settle();
}

const keptOf = (run: string, to: "en" | "ja" = "en") =>
  localStorage.getItem(`spot.translation:${to}\nsource\n${run}`);

// For a run that no record of Haiku holds, such as one with an escape, or a reply that Haiku didn't
// give, each written by hand in the shape of the recorded ones.
async function answerRun(run: string, translations: Record<string, unknown>[]): Promise<void> {
  await readRun(run);
  settleResult(commandIdAt(0), { translations });
  await settle();
}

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
])(
  "Given %s, when the translation of its prose comes, then the translation reads in the prose's place, the rest as written, and the browser keeps the run so",
  async (_, run, translations, translated) => {
    const before = (await notices()).length;
    await answerRun(run, translations);
    expect([translationOf(run, "source"), keptOf(run), (await notices()).slice(before)]).toEqual([
      translated,
      translated,
      [],
    ]);
  },
);

test("Given a run of a file's source with nothing to translate, when its reply comes with no translation, then the run reads as written, and the browser keeps it, so that it isn't sent again", async () => {
  const run = "const limit = 3;\nrun(limit);";
  await answerRun(run, []);
  expect([translationOf(run, "source"), keptOf(run)]).toEqual([run, run]);
});

test.each([
  [
    "English",
    "Japanese",
    "ja" as const,
    recorded.calls["model.complete, a run of JSON in English into Japanese"],
    [
      "     {",
      '      "id": "N1",',
      '      "about": "モジュールの冒頭",',
      '      "what": "保守者が初めて出会う時点で、各モジュールが単独で決める一つのことを、冒頭で述べているか？",',
      '      "why": "一つの振る舞いを変えたい保守者は、本体を読まずに、モジュールの冒頭で述べられていることから開くべき一つのモジュールを見つけ、その一か所でコードを変更できる。",',
    ],
  ],
  [
    "Japanese",
    "English",
    "en" as const,
    recorded.calls["model.complete, a run of JSON in Japanese into English"],
    [
      "     {",
      '      "id": "N1",',
      '      "about": "Module opening",',
      '      "what": "Does each module state, in the first place a maintainer sees, the one thing that only that module decides?",',
      '      "why": "A maintainer who has one behavior to change finds the module to open from what each module states at its start, without reading the body, and changes the code in that one place.",',
    ],
  ],
])(
  "Given a run of a JSON file's source in %s, when Haiku's translations of its prose into %s come, then its values read in it, each line's spaces, key, quotes, and comma as written, and the browser keeps the run so",
  async (_, __, to, { asked: request, result }, lines) => {
    const before = (await notices()).length;
    const run = request.text;
    await readRun(run, to);
    settleResult(commandIdAt(0), translatedOf({ isAnswered: true, text: result.text }, request));
    await settle();
    const translated = lines.join("\n");
    expect([
      translationOf(run, "source"),
      keptOf(run, to),
      (await notices()).slice(before),
    ]).toEqual([translated, translated, []]);
  },
);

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
  "Given a run of a file's source, when one of its translations comes with %s, then its line alone stays as written, and the browser doesn't keep the run",
  async (_, run, unplaced) => {
    await answerRun(run, [
      unplaced,
      { lineNumber: 1, prose: "一行目です。", translation: "It's line one." },
    ]);
    expect([translationOf(run, "source"), keptOf(run)]).toEqual([
      run.replace("一行目です。", "It's line one."),
      null,
    ]);
  },
);

// The page tells of one reason once while it lives, so the case reads on a page of its own.
test("Given two runs with translations that don't fit into their lines, when they come, then the user is told once that those lines show as written", async () => {
  inLanguage("en");
  const page = await translationsAnew("unplaced");
  const before = (await notices()).length;
  open();
  replyTimes("POST /api/commands, tree", 2);
  page.translationOf("// 前半です。", "source");
  page.translationOf("// 後半です。", "source");
  await settle();
  const unplaced = { lineNumber: 1, prose: "別の文です。", translation: "It's another." };
  settleResult(commandIdAt(0), { translations: [unplaced, { ...unplaced, lineNumber: 2 }] });
  settleResult(commandIdAt(1), { translations: [unplaced] });
  await settle();
  expect((await notices()).slice(before)).toEqual([
    {
      type: "error",
      title:
        "spot: the translation of some lines doesn't fit into them, so those lines show as written",
    },
  ]);
});

test("Given a run of a file's source, when a translation in its reply has no line's number, then the run stays as written, the browser keeps nothing, and the user is told why", async () => {
  const run = '{\n  "about": "番号なしです。"\n}';
  const before = (await notices()).length;
  await answerRun(run, [{ prose: "番号なしです。", translation: "It has none." }]);
  expect([translationOf(run, "source"), keptOf(run), (await notices()).slice(before)]).toEqual([
    undefined,
    null,
    [
      {
        type: "error",
        title:
          'spot: the translate result\'s "translations" must be a list of objects of a "lineNumber" and the texts "prose" and "translation", not left out at 0.lineNumber',
      },
    ],
  ]);
});
