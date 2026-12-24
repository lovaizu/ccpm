import { asked, bodiesAsked, commandIdAt, notices, replyTimes, settle } from "../browser";
import { afterEach, beforeEach, expect, test } from "bun:test";
import { flush } from "solid-js";
import * as v from "valibot";
import { setLanguage } from "../../../../src/i18n/language";
import { open, settle as settleResult } from "../../../../src/state/commands";
import { type FileProse, PASSAGE_CHARS } from "../../../../src/state/passages";
import { restorePreferences } from "../../../../src/state/preferences";
import { type FileTranslation, translationOfFile } from "../../../../src/state/translations";
import { passageTranslated } from "../../../../../../plugins/spot/hooks/translate";
import recorded from "../../hooks/recorded/claude-code-2.1.358.json";

const Page = v.object({
  translationOfFile: v.custom<typeof translationOfFile>((value) => typeof value === "function"),
});

const Asked = v.object({
  command: v.literal("passage"),
  params: v.object({
    model: v.string(),
    blocks: v.array(v.object({ id: v.number() })),
    names: v.optional(v.unknown()),
    context: v.record(v.string(), v.unknown()),
  }),
});

const Texts = v.object({
  params: v.object({ blocks: v.array(v.object({ text: v.string() })) }),
});

let pages = 0;

// The module anew, as each page loads it, so that each case starts from what the browser kept alone.
async function openPage(): Promise<v.InferOutput<typeof Page>> {
  pages += 1;
  return v.parse(Page, await import(`../../../../src/state/translations.ts?file-${pages}`));
}

function pickModel(translationModel: "sonnet" | "haiku"): void {
  restorePreferences({ language: "ja", translationModel });
  flush();
}

beforeEach(() => {
  open();
  replyTimes("POST /api/commands, tree", 20);
  pickModel("sonnet");
});

afterEach(() => {
  localStorage.clear();
  restorePreferences({});
  setLanguage("en");
  flush();
});

// Each block is a passage of its own, as it's longer than any passage.
const long = (words: string) => words + " note".repeat(PASSAGE_CHARS.sonnet.rest / 5);
const TEXTS = [long("One."), long("Two."), long("Three.")];
const fileOf = (texts: readonly string[], path = "README.md"): FileProse => ({
  path,
  form: "markdown",
  blocks: texts.map((text, id) => ({ id, text })),
  words: texts,
});

const NAMES = [{ written: "note", name: "メモ" }];

/** What each passage asked for since the last call: its blocks, its context, and its names. */
async function sent(): Promise<unknown[]> {
  await settle();
  const passages = bodiesAsked().map((body) => v.parse(Asked, body).params);
  asked.length = 0;
  return passages.map(({ model, blocks, names, context }) => [
    model,
    blocks.map(({ id }) => id),
    Object.keys(context),
    names,
  ]);
}

async function answer(at: number, id: number, text: string, names: unknown[] = []): Promise<void> {
  settleResult(commandIdAt(at), { names, blocks: [{ id, text }] });
  await settle();
  flush();
}

const readIn = (translation: FileTranslation | undefined, texts = TEXTS) =>
  texts.map((text) => translation?.of(text));

test("Given a file with no names kept, when it's translated, then its first passage goes alone with the whole file, and once it brings the names, the others go side by side with them, each showing as it comes, until none is on its way", async () => {
  const page = await openPage();
  const translation = page.translationOfFile(fileOf(TEXTS));
  const first = await sent();
  const before = [readIn(translation), translation?.isComing()];
  await answer(0, 0, "一。", NAMES);
  const others = await sent();
  await answer(2, 2, "三。");
  const between = [readIn(translation), translation?.isComing()];
  await answer(1, 1, "二。");
  expect([first, before, others, between, readIn(translation), translation?.isComing()]).toEqual([
    [["sonnet", [0], ["whole"], undefined]],
    [[undefined, undefined, undefined], true],
    [
      ["sonnet", [1], ["above", "around"], NAMES],
      ["sonnet", [2], ["above", "around"], NAMES],
    ],
    [["一。", undefined, "三。"], true],
    ["一。", "二。", "三。"],
    false,
  ]);
});

// The sizes as measured on 2026-12-23 are 1200 and 9000 characters for Sonnet, 1500 and 3000 for
// Haiku.
test.each([
  ["sonnet" as const, [4, 30, 6]],
  ["haiku" as const, [5, 10, 10, 10, 5]],
])(
  "Given a file of 40 blocks of 300 characters, when %s translates it, then the first passage holds as many as its first size takes, and each later one as its larger size takes",
  async (model, sizes) => {
    pickModel(model);
    const page = await openPage();
    const texts = Array.from({ length: 40 }, (_, index) => `Note ${index}.`.padEnd(300, " note"));
    page.translationOfFile(fileOf(texts));
    await settle();
    const passages = () =>
      bodiesAsked().map((body) => v.parse(Asked, body).params.blocks.map(({ id }) => id));
    const [first = []] = passages();
    settleResult(commandIdAt(0), {
      names: NAMES,
      blocks: first.map((id) => ({ id, text: "メモ。" })),
    });
    await settle();
    expect(passages().map((ids) => ids.length)).toEqual(sizes);
  },
);

test("Given a file with no names kept, when its first passage fails, then it stays as written, the user is told why, and the next goes alone with the whole file in its place", async () => {
  const page = await openPage();
  const told = (await notices()).length;
  const translation = page.translationOfFile(fileOf(TEXTS));
  await sent();
  settleResult(commandIdAt(0), {
    error: "spot: Claude Sonnet didn't translate the passage: overloaded",
  });
  const next = await sent();
  await answer(1, 1, "二。", NAMES);
  expect([next, await sent(), readIn(translation), (await notices()).slice(told)]).toEqual([
    [["sonnet", [1], ["whole"], undefined]],
    [["sonnet", [2], ["above", "around"], NAMES]],
    [undefined, "二。", undefined],
    [{ type: "error", title: "spot: Claude Sonnet didn't translate the passage: overloaded" }],
  ]);
});

test("Given two files whose passages fail for one reason, when their refusals come, then the user is told why once", async () => {
  const told = (await notices()).length;
  translationOfFile(fileOf(["One."], "docs/failed.md"));
  translationOfFile(fileOf(["One."], "docs/failed-too.md"));
  await sent();
  const error = "spot: Claude Sonnet didn't translate the passage: rate limited";
  settleResult(commandIdAt(0), { error });
  settleResult(commandIdAt(1), { error });
  await settle();
  expect((await notices()).slice(told)).toEqual([{ type: "error", title: error }]);
});

test("Given a file whose first passage is still on its way, when it's read again with a block added, then nothing goes until the names come, and each block that both hold goes once", async () => {
  const page = await openPage();
  const before = page.translationOfFile(fileOf(TEXTS.slice(0, 2)));
  const first = await sent();
  const after = page.translationOfFile(fileOf(TEXTS));
  const meanwhile = await sent();
  await answer(0, 0, "一。", NAMES);
  const others = await sent();
  await answer(1, 1, "二。");
  await answer(2, 2, "三。");
  expect([first, meanwhile, others, readIn(before, TEXTS.slice(0, 2)), readIn(after)]).toEqual([
    [["sonnet", [0], ["whole"], undefined]],
    [],
    [
      ["sonnet", [1], ["above", "around"], NAMES],
      ["sonnet", [2], ["above", "around"], NAMES],
    ],
    ["一。", "二。"],
    ["一。", "二。", "三。"],
  ]);
});

test("Given a file whose first passage is still on its way, when a block that waits is edited, then the block as it was never goes, and once the edit is undone, it goes", async () => {
  const edited = [TEXTS[0] ?? "", long("Edited."), TEXTS[2] ?? ""];
  translationOfFile(fileOf(TEXTS, "docs/edited.md"));
  await sent();
  translationOfFile(fileOf(edited, "docs/edited.md"));
  await answer(0, 0, "一。", NAMES);
  const others = bodiesAsked().map((body) => v.parse(Texts, body).params.blocks[0]?.text);
  await sent();
  const undone = translationOfFile(fileOf(TEXTS, "docs/edited.md"));
  const again = await sent();
  await answer(3, 1, "二。");
  expect([others, again, undone?.of(TEXTS[1] ?? "")]).toEqual([
    [edited[1], edited[2]],
    [["sonnet", [1], ["above", "around"], NAMES]],
    "二。",
  ]);
});

test("Given a file that holds one text in two places, when it's translated, then the text goes once, and reads in both", async () => {
  const translation = translationOfFile(fileOf(["Name", "Size", "Name"], "docs/table.md"));
  const asked = await sent();
  settleResult(commandIdAt(0), {
    names: NAMES,
    blocks: [
      { id: 0, text: "名前" },
      { id: 1, text: "大きさ" },
    ],
  });
  await settle();
  flush();
  expect([asked, readIn(translation, ["Name", "Size", "Name"])]).toEqual([
    [["sonnet", [0, 1], ["whole"], undefined]],
    ["名前", "大きさ", "名前"],
  ]);
});

test("Given a file translated on a page before, when it's opened again with one block changed, then that block alone goes, with the names kept, and the others read at once", async () => {
  const before = await openPage();
  before.translationOfFile(fileOf(TEXTS, "docs/again.md"));
  await sent();
  await answer(0, 0, "一。", NAMES);
  await sent();
  // A name for what has one already doesn't take its place, as the user has read it so called.
  await answer(1, 1, "二。", [{ written: "note", name: "ノート" }]);
  await answer(2, 2, "三。", [{ written: "pick", name: "指定箇所" }]);
  const changed = [TEXTS[0] ?? "", long("A pick."), TEXTS[2] ?? ""];
  const translation = translationOfFile(fileOf(changed, "docs/again.md"));
  expect([await sent(), readIn(translation, changed)]).toEqual([
    [["sonnet", [1], ["above", "around"], [...NAMES, { written: "pick", name: "指定箇所" }]]],
    ["一。", undefined, "三。"],
  ]);
});

test("Given a file translated by Sonnet, when the user picks Haiku and then Sonnet again, then Haiku is asked for its own translation and names, and Sonnet's reads again with nothing asked", async () => {
  const page = await openPage();
  const file = fileOf([TEXTS[0] ?? ""]);
  page.translationOfFile(file);
  await sent();
  await answer(0, 0, "Sonnet の訳。", NAMES);
  pickModel("haiku");
  const byHaiku = page.translationOfFile(file);
  const toHaiku = await sent();
  await answer(1, 0, "Haiku の訳。", NAMES);
  const shown = byHaiku?.of(TEXTS[0] ?? "");
  pickModel("sonnet");
  const again = page.translationOfFile(file)?.of(TEXTS[0] ?? "");
  expect([toHaiku, shown, again, await sent()]).toEqual([
    [["haiku", [0], ["whole"], undefined]],
    "Haiku の訳。",
    "Sonnet の訳。",
    [],
  ]);
});

test("Given a passage of two blocks, when its reply leaves one out, then that block stays as written, the user is told, and it alone goes again on a page opened anew", async () => {
  const page = await openPage();
  const told = (await notices()).length;
  const texts = ["It keeps each note.", "A pick names its lines."];
  const translation = page.translationOfFile(fileOf(texts));
  await sent();
  await answer(0, 1, "指定箇所は行を示します。", NAMES);
  const shown = readIn(translation, texts);
  const anew = await openPage();
  anew.translationOfFile(fileOf(texts));
  expect([shown, translation?.isComing(), (await notices()).slice(told), await sent()]).toEqual([
    [undefined, "指定箇所は行を示します。"],
    false,
    [
      {
        type: "error",
        title: "spot: Claude の訳に抜けた部分があるため、その部分を書かれたまま表示します",
      },
    ],
    [["sonnet", [0], ["above", "around"], NAMES]],
  ]);
});

test("Given a block whose translation comes blank, when it comes, then the block stays as written, and the user is told that the translation leaves it out", async () => {
  const told = (await notices()).length;
  const translation = translationOfFile(fileOf(["It keeps each note."], "docs/blank.md"));
  await sent();
  await answer(0, 0, " ", NAMES);
  expect([
    readIn(translation, ["It keeps each note."]),
    (await notices()).slice(told).map(({ title }) => title),
  ]).toEqual([
    [undefined],
    ["spot: Claude の訳に抜けた部分があるため、その部分を書かれたまま表示します"],
  ]);
});

test.each([
  ["markdown" as const, '"blocks", each an "id" and a "text"'],
  ["source" as const, '"translations", each a "lineNumber", a "prose", and a "translation"'],
])(
  "Given a passage of the form %s, when a result of another shape comes, then the passage stays as written, and the user is told what it must hold",
  async (form, held) => {
    const file = { ...fileOf(["It keeps each note."], "docs/shape.md"), form };
    const translation = translationOfFile(file);
    await sent();
    settleResult(commandIdAt(0), { names: [] });
    await settle();
    flush();
    expect([
      readIn(translation, ["It keeps each note."]),
      translation?.isComing(),
      (await notices()).at(-1)?.title,
    ]).toEqual([
      [undefined],
      false,
      `spot: Claude Code から読み取れない訳が届きました: a passage's translation must be a JSON object of "names", each a "written" and a "name", and ${held}, not left out`,
    ]);
  },
);

test("Given a rendered file mostly in the page's language, when it's translated, then it reads as written, and nothing goes", async () => {
  const translation = translationOfFile(fileOf(["各メモを残します。", "Notes"]));
  expect([translation, await sent()]).toEqual([undefined, []]);
});

test.each([
  [
    "with prose that its line doesn't hold, then that line stays as written, and its run alone goes",
    { lineNumber: 5, prose: "It stopped.", translation: "終わります。" },
    [4],
  ],
  [
    "blank, then that line stays as written, and its run alone goes",
    { lineNumber: 5, prose: "It ends.", translation: " " },
    [4],
  ],
  [
    "of a line that neither run holds, then both runs go",
    { lineNumber: 6, prose: "It ends.", translation: "終わります。" },
    [1, 4],
  ],
])(
  "Given a passage of two runs of a code file, when one of its pieces comes %s again on a page opened anew, while each other piece reads in its own line, and the user is told",
  async (_, unplaced, again) => {
    const page = await openPage();
    const told = (await notices()).length;
    const runs = ["// It keeps notes.\nrun();", "// It stops.\n// It ends."];
    const file: FileProse = {
      path: "src/a.ts",
      form: "source",
      blocks: [
        { id: 1, text: runs[0] ?? "" },
        { id: 4, text: runs[1] ?? "" },
      ],
    };
    const translation = page.translationOfFile(file);
    await sent();
    settleResult(commandIdAt(0), {
      names: NAMES,
      translations: [
        { lineNumber: 1, prose: "It keeps notes.", translation: "メモを残します。" },
        { lineNumber: 4, prose: "It stops.", translation: "止まります。" },
        unplaced,
      ],
    });
    await settle();
    const shown = readIn(translation, runs);
    const anew = await openPage();
    anew.translationOfFile(file);
    expect([shown, (await notices()).slice(told), await sent()]).toEqual([
      ["// メモを残します。\nrun();", "// 止まります。\n// It ends."],
      [
        {
          type: "error",
          title: "spot: 一部の行は、届いた訳がその行に当てはまらないため、書かれたまま表示します",
        },
      ],
      [["sonnet", again, ["above", "around"], NAMES]],
    ]);
  },
);

test("Given two code files, when a piece of each comes that doesn't fit into its file's lines, then the user is told once that those lines show as written", async () => {
  const told = (await notices()).length;
  const blocks = [{ id: 1, text: "// It stops." }];
  for (const path of ["src/one.ts", "src/two.ts"]) {
    translationOfFile({ path, form: "source", blocks });
  }
  await sent();
  const unplaced = { lineNumber: 1, prose: "It stopped.", translation: "止まりました。" };
  settleResult(commandIdAt(0), { names: [], translations: [unplaced] });
  settleResult(commandIdAt(1), { names: [], translations: [{ ...unplaced, lineNumber: 2 }] });
  await settle();
  expect((await notices()).slice(told).map(({ title }) => title)).toEqual([
    "spot: 一部の行は、届いた訳がその行に当てはまらないため、書かれたまま表示します",
  ]);
});

test.each([
  [
    "English",
    "Japanese",
    recorded.calls["model.complete, a passage of a JSON file in English into Japanese, by Haiku"],
    [
      "     {",
      '      "id": "N1",',
      '      "about": "モジュールの冒頭",',
      '      "what": "各モジュールは、保守担当者が最初に目にする場所で、そのモジュールだけが決める一つのことを示していますか？",',
      '      "why": "ある動作を変えたい保守担当者は、モジュールの冒頭に書かれた内容を見て、本体を読まずに開くべき一つのモジュールを見つけ、その一か所でコードを変更できます。",',
    ],
  ],
  [
    "Japanese",
    "English",
    recorded.calls["model.complete, a passage of a JSON file in Japanese into English, by Haiku"],
    [
      "     {",
      '      "id": "N1",',
      '      "about": "Module opening",',
      '      "what": "Does each module state, in the place a maintainer sees first, one thing that only that module decides?",',
      '      "why": "A maintainer who wants to change one behavior finds the right module by reading what each module states at its opening, without reading the body, and changes the code in that one place.",',
    ],
  ],
])(
  "Given a run of a JSON file in %s, when Haiku's translations of its prose into %s come, then its values read in it, each line's spaces, key, quotes, and comma as written, and a page opened anew asks for nothing",
  async (_, __, { asked: request, result }, lines) => {
    const { blocks, language } = request;
    restorePreferences({ language: language === "en" ? "en" : "ja", translationModel: "haiku" });
    flush();
    const page = await openPage();
    const file: FileProse = { path: "practice.json", form: "source", blocks };
    const translation = page.translationOfFile(file);
    await sent();
    settleResult(
      commandIdAt(0),
      passageTranslated({ isAnswered: true, text: result.text }, request),
    );
    await settle();
    const shown = readIn(
      translation,
      blocks.map(({ text }) => text),
    );
    const anew = await openPage();
    anew.translationOfFile(file);
    expect([shown, await sent()]).toEqual([[lines.join("\n")], []]);
  },
);
