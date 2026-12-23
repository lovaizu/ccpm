import { asked, bodiesAsked, commandIdAt, notices, replyTimes, settle } from "../browser";
import { afterEach, beforeEach, expect, test } from "bun:test";
import { flush } from "solid-js";
import * as v from "valibot";
import { setLanguage } from "../../../../src/i18n/language";
import { open, settle as settleResult } from "../../../../src/state/commands";
import { type FileProse, PASSAGE_CHARS } from "../../../../src/state/passages";
import { restorePreferences } from "../../../../src/state/preferences";
import { type FileTranslation, translationOfFile } from "../../../../src/state/translations";

// TODO(rn@ccpm): each case is `failing` until the task that its mark names builds
// translationOfFile(), and then loses the word.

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

// 003
test.failing(
  "Given a file with no names kept, when it's translated, then its first passage goes alone with the whole file, and once it brings the names, the others go side by side with them, each showing as it comes, until none is on its way",
  async () => {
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
  },
);

// 003
test.failing(
  "Given a file with no names kept, when its first passage fails, then it stays as written, the user is told why, and the next goes alone with the whole file in its place",
  async () => {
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
  },
);

// 003
test.failing(
  "Given a file translated on a page before, when it's opened again with one block changed, then that block alone goes, with the names kept, and the others read at once",
  async () => {
    const before = await openPage();
    before.translationOfFile(fileOf(TEXTS));
    await sent();
    await answer(0, 0, "一。", NAMES);
    await sent();
    // A name for what has one already doesn't take its place, as the user has read it so called.
    await answer(1, 1, "二。", [{ written: "note", name: "ノート" }]);
    await answer(2, 2, "三。", [{ written: "pick", name: "指定箇所" }]);
    const page = await openPage();
    const changed = [TEXTS[0] ?? "", long("A pick."), TEXTS[2] ?? ""];
    const translation = page.translationOfFile(fileOf(changed));
    expect([await sent(), readIn(translation, changed)]).toEqual([
      [["sonnet", [1], ["above", "around"], [...NAMES, { written: "pick", name: "指定箇所" }]]],
      ["一。", undefined, "三。"],
    ]);
  },
);

// 003
test.failing(
  "Given a file translated by Sonnet, when the user picks Haiku and then Sonnet again, then Haiku is asked for its own translation and names, and Sonnet's reads again with nothing asked",
  async () => {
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
  },
);

// 003
test.failing(
  "Given a passage of two blocks, when its reply leaves one out, then that block stays as written, the user is told, and it alone goes again on a page opened anew",
  async () => {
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
  },
);

// 003
test.failing(
  "Given a rendered file mostly in the page's language, when it's translated, then it reads as written, and nothing goes",
  async () => {
    const translation = translationOfFile(fileOf(["各メモを残します。", "Notes"]));
    expect([translation, await sent()]).toEqual([undefined, []]);
  },
);

// 005
test.failing(
  "Given a passage of two runs of a code file, when its pieces come, one of them on a line that its run doesn't hold so, then each other piece reads in its own line, that line as written, and only the run with all its pieces is kept",
  async () => {
    const page = await openPage();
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
        { lineNumber: 5, prose: "It stopped.", translation: "終わります。" },
      ],
    });
    await settle();
    const shown = readIn(translation, runs);
    const anew = await openPage();
    anew.translationOfFile(file);
    expect([shown, await sent()]).toEqual([
      ["// メモを残します。\nrun();", "// 止まります。\n// It ends."],
      [["sonnet", [4], ["above", "around"], NAMES]],
    ]);
  },
);
