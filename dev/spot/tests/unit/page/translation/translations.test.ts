import {
  app,
  open,
  restorePreferences,
  setLanguage,
  settleResult,
  t,
  takePart,
  translationOfFile,
  translations,
} from "../rig";
import type { FileTranslation } from "../../../../src/features/sheet/open";
import { asked, bodiesAsked, commandIdAt, notices, replyTimes, settle } from "../browser";
import { afterEach, beforeEach, expect, test } from "bun:test";
import { flush } from "solid-js";
import * as v from "valibot";
import { keepNames } from "../../../../src/translation/keptTranslations";
import type { FileProse } from "../../../../src/features/sheet/fileProse";
import {
  passageEnded,
  passagePartsOf,
} from "../../../../../../plugins/spot/hooks/domain/translation";
import { PassageSent } from "../translating";
import recorded from "../../hooks/recorded/claude-code-2.1.358.json";
import { makeTranslations } from "../../../../src/translation/translations";

const Asked = v.variant("command", [
  PassageSent,
  v.object({ command: v.literal("names"), params: v.unknown() }),
]);

// Anew, as each page loads it, so that a case starts from what the browser kept alone.
async function openPage() {
  const page = makeTranslations({
    ask: app.commands.ask,
    language: app.language,
    model: app.preferences.translationModel,
    link: app.link,
    t,
  });
  return { translationOfFile: page.file };
}

function pickModel(translationModel: "sonnet" | "haiku"): void {
  restorePreferences({ language: "ja", translationModel });
  flush();
}

beforeEach(() => {
  open();
  replyTimes("POST /api/commands, tree", 40);
  read = 0;
  pickModel("sonnet");
});

afterEach(() => {
  localStorage.clear();
  restorePreferences({});
  setLanguage("en");
  flush();
});

// Each block is a passage of its own, as it's longer than any passage.
const long = (words: string) => words.padEnd(5001, " note");
const TEXTS = [long("One."), long("Two."), long("Three.")];
const fileOf = (texts: readonly string[], path = "README.md"): FileProse => ({
  path,
  form: "markdown",
  blocks: texts.map((text, id) => ({ id, text })),
  words: texts,
});

const NAMES = [{ written: "note", name: "メモ" }];

let read = 0;

const commands = () => bodiesAsked().map((body) => v.parse(Asked, body));

/** What went since the last call: "names", or a passage's model, its blocks, its names, and "again". */
async function sent(): Promise<unknown[]> {
  await settle();
  const all = commands();
  const went = all.slice(read);
  read = all.length;
  return went.map(({ command, params }) =>
    command === "names"
      ? command
      : [
          params.model,
          params.blocks.map(({ id }) => id),
          ...(params.names ? [params.names] : []),
          ...(params.isAskedAgain ? ["again"] : []),
        ],
  );
}

/** `index` counts the passages alone, or the requests for names alone, in the order that they went. */
function idOf(command: "passage" | "names", index: number): string {
  const places = commands().flatMap((each, at) => (each.command === command ? [at] : []));
  return commandIdAt(places[index] ?? asked.length);
}

async function shown(): Promise<void> {
  await settle();
  flush();
}

/** What of a passage's reply has come so far: a list of its blocks or pieces. */
async function part(index: number, ...items: unknown[]): Promise<void> {
  takePart(idOf("passage", index), items);
  await shown();
}

async function end(index: number, ended: Record<string, string> = {}): Promise<void> {
  settleResult(idOf("passage", index), ended);
  await shown();
}

async function answer(index: number, id: number, text: string): Promise<void> {
  await part(index, { id, text });
  await end(index);
}

async function name(names: unknown[] = NAMES, index = 0): Promise<void> {
  settleResult(idOf("names", index), { names });
  await shown();
}

const readIn = (translation: FileTranslation | undefined, texts = TEXTS) =>
  texts.map((text) => translation?.of(text));

const toldSince = async (told: number) => (await notices()).slice(told).map(({ title }) => title);

const LEFT_OUT = "spot: Claude の訳に抜けた部分があるため、その部分を書かれたまま表示します";
const UNPLACED = "spot: 一部の行は、届いた訳がその行に当てはまらないため、書かれたまま表示します";
const ABORTED = "spot: Claude Sonnet didn't translate the passage: aborted";

test("Given a file with no names kept, when it's translated, then its first passage and its names go at once, and the others side by side with the names once both the passage's first translation and the names came", async () => {
  const page = await openPage();
  page.translationOfFile(fileOf(TEXTS));
  const first = await sent();
  await part(0, { id: 0, text: "一。" });
  const beforeNames = await sent();
  await name();
  expect([first, beforeNames, await sent()]).toEqual([
    [["sonnet", [0]], "names"],
    [],
    [
      ["sonnet", [1], NAMES],
      ["sonnet", [2], NAMES],
    ],
  ]);
});

test("Given a file whose names came first, when the first passage's first translation comes, then the others go", async () => {
  const page = await openPage();
  page.translationOfFile(fileOf(TEXTS));
  await sent();
  await name();
  const before = await sent();
  await part(0, { id: 0, text: "一。" });
  expect([before, (await sent()).length]).toEqual([[], 2]);
});

test("Given a passage of two blocks, when the model writes each, then each shows as it comes, while translations are on their way until the reply ends", async () => {
  const page = await openPage();
  const texts = ["It keeps each note.", "A pick names its lines."];
  const translation = page.translationOfFile(fileOf(texts));
  const now = () => [...readIn(translation, texts), translation?.isComing()];
  await sent();
  const before = now();
  await part(0, { id: 0, text: "各メモを残します。" });
  const afterOne = now();
  await part(0, { id: 1, text: "指定箇所は行を示します。" });
  const afterTwo = now();
  await end(0);
  expect([before, afterOne, afterTwo, now()]).toEqual([
    [undefined, undefined, true],
    ["各メモを残します。", undefined, true],
    ["各メモを残します。", "指定箇所は行を示します。", true],
    ["各メモを残します。", "指定箇所は行を示します。", false],
  ]);
});

// The sizes as tried on 2026-12-24 are 900 characters for the first passage and for Haiku's others,
// and 5000 for Sonnet's.
test.each([
  ["sonnet" as const, [3, 16, 16, 5]],
  ["haiku" as const, [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 1]],
])(
  "Given a file of 40 blocks of 300 characters, when %s translates it, then the first passage holds 900 characters, and each later one as many as its size takes",
  async (model, sizes) => {
    pickModel(model);
    const page = await openPage();
    const texts = Array.from({ length: 40 }, (_, index) => `Note ${index}.`.padEnd(300, " note"));
    page.translationOfFile(fileOf(texts));
    await sent();
    await name();
    await end(0, { error: ABORTED });
    expect(
      commands().flatMap((each) => (each.command === "names" ? [] : [each.params.blocks.length])),
    ).toEqual(sizes);
  },
);

test("Given a file whose names can't be made, when the refusal comes, then the others go without names, and the user is told nothing", async () => {
  const page = await openPage();
  const told = (await notices()).length;
  page.translationOfFile(fileOf(TEXTS));
  await sent();
  await part(0, { id: 0, text: "一。" });
  settleResult(idOf("names", 0), { error: "spot: Claude Sonnet didn't name the file's things" });
  expect([await sent(), await toldSince(told)]).toEqual([
    [
      ["sonnet", [1]],
      ["sonnet", [2]],
    ],
    [],
  ]);
});

test("Given a file whose names came, when its first passage fails, then it stays as written, the user is told why, and the others go", async () => {
  const page = await openPage();
  const told = (await notices()).length;
  const translation = page.translationOfFile(fileOf(TEXTS));
  await sent();
  await name();
  await end(0, { error: ABORTED });
  expect([(await sent()).length, readIn(translation), await toldSince(told)]).toEqual([
    2,
    [undefined, undefined, undefined],
    [ABORTED],
  ]);
});

test("Given a file with one block translated, one that failed and one that the second reply left out, when Translate is turned on again, then nothing goes before askAgain, and after it the last two alone, the user told again why", async () => {
  const told = (await notices()).length;
  translationOfFile(fileOf(TEXTS));
  await sent();
  await name();
  await answer(0, 0, "一。");
  await sent();
  await end(1, { error: ABORTED });
  await end(2);
  await sent();
  // The second reply for the block left out, which holds it no more than the first.
  await end(3);
  translationOfFile(fileOf(TEXTS));
  const before = await sent();
  translations().askAgain("README.md");
  translationOfFile(fileOf(TEXTS));
  const after = await sent();
  await end(4, { error: ABORTED });
  const then = await sent();
  const blocks = [...after, ...then].map((each) => v.parse(v.array(v.unknown()), each)[1]);
  expect([before, blocks, await toldSince(told)]).toEqual([
    [],
    [[1], [2]],
    [ABORTED, LEFT_OUT, ABORTED],
  ]);
});

test("Given a file whose translation failed, when another file's Translate is turned on again, then nothing of the failed one goes", async () => {
  translationOfFile(fileOf(["One."], "docs/left.md"));
  await sent();
  await name();
  await end(0, { error: ABORTED });
  translations().askAgain("README.md");
  translationOfFile(fileOf(["One."], "docs/left.md"));
  expect(await sent()).toEqual([]);
});

test("Given two files whose passages fail for one reason, when their refusals come, then the user is told why once", async () => {
  const told = (await notices()).length;
  translationOfFile(fileOf(["One."], "docs/failed.md"));
  translationOfFile(fileOf(["One."], "docs/failed-too.md"));
  await sent();
  const error = "spot: Claude Sonnet didn't translate the passage: rate limited";
  await end(0, { error });
  await end(1, { error });
  expect(await toldSince(told)).toEqual([error]);
});

test("Given a file whose first passage is still on its way, when it's read again with a block added, then nothing goes until that passage and the names come, and each block that both hold goes once", async () => {
  const page = await openPage();
  const before = page.translationOfFile(fileOf(TEXTS.slice(0, 2)));
  await sent();
  const after = page.translationOfFile(fileOf(TEXTS));
  const meanwhile = await sent();
  await name();
  await answer(0, 0, "一。");
  const others = await sent();
  await answer(1, 1, "二。");
  await answer(2, 2, "三。");
  expect([meanwhile, others, readIn(before, TEXTS.slice(0, 2)), readIn(after)]).toEqual([
    [],
    [
      ["sonnet", [1], NAMES],
      ["sonnet", [2], NAMES],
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
  await name();
  await answer(0, 0, "一。");
  const others = commands().flatMap((each) =>
    each.command === "names" ? [] : each.params.blocks.map(({ text }) => text),
  );
  await sent();
  const undone = translationOfFile(fileOf(TEXTS, "docs/edited.md"));
  const again = await sent();
  await answer(3, 1, "二。");
  expect([others, again, undone?.of(TEXTS[1] ?? "")]).toEqual([
    edited,
    [["sonnet", [1], NAMES]],
    "二。",
  ]);
});

test("Given a file that holds one text in two places, when it's translated, then the text goes once, and reads in both", async () => {
  const texts = ["Name", "Size", "Name"];
  const translation = translationOfFile(fileOf(texts, "docs/table.md"));
  const [passage] = await sent();
  await part(0, { id: 0, text: "名前" }, { id: 1, text: "大きさ" });
  expect([passage, readIn(translation, texts)]).toEqual([
    ["sonnet", [0, 1]],
    ["名前", "大きさ", "名前"],
  ]);
});

test("Given a file translated on a page before, when it's opened again with one block changed, then that block alone goes, with the names kept, and the others read at once", async () => {
  const before = await openPage();
  before.translationOfFile(fileOf(TEXTS, "docs/again.md"));
  await sent();
  await name();
  await answer(0, 0, "一。");
  await answer(1, 1, "二。");
  await answer(2, 2, "三。");
  await sent();
  const changed = [TEXTS[0] ?? "", long("A note."), TEXTS[2] ?? ""];
  const translation = translationOfFile(fileOf(changed, "docs/again.md"));
  expect([await sent(), readIn(translation, changed)]).toEqual([
    [["sonnet", [1], NAMES]],
    ["一。", undefined, "三。"],
  ]);
});

test("Given a file translated by Sonnet, when the user picks Haiku and then Sonnet again, then Haiku translates it by the same names, and Sonnet's translation reads again with nothing asked", async () => {
  const page = await openPage();
  const [text = ""] = TEXTS;
  const file = fileOf([text]);
  page.translationOfFile(file);
  await sent();
  await name();
  await answer(0, 0, "Sonnet の訳。");
  pickModel("haiku");
  const byHaiku = page.translationOfFile(file);
  const toHaiku = await sent();
  await answer(1, 0, "Haiku の訳。");
  const shownByHaiku = byHaiku?.of(text);
  pickModel("sonnet");
  const again = page.translationOfFile(file)?.of(text);
  expect([toHaiku, shownByHaiku, again, await sent()]).toEqual([
    [["haiku", [0], NAMES]],
    "Haiku の訳。",
    "Sonnet の訳。",
    [],
  ]);
});

test("Given a file whose names are on their way, when the user picks the other model, then its passages wait for the same names, which are asked for once", async () => {
  const page = await openPage();
  page.translationOfFile(fileOf(TEXTS));
  await sent();
  pickModel("haiku");
  page.translationOfFile(fileOf(TEXTS));
  const toHaiku = await sent();
  await end(1, { error: ABORTED });
  await name();
  expect([toHaiku, await sent()]).toEqual([
    [["haiku", [0]]],
    [
      ["haiku", [1], NAMES],
      ["haiku", [2], NAMES],
    ],
  ]);
});

const PAIR = ["It keeps each note.", "A pick names its lines."];

test.each([
  ["breaks off", { id: 0, text: "各メモを残します。" }, { error: ABORTED }, ABORTED, [1]],
  [
    "ends out of its shape",
    { id: 0, text: "各メモを残します。" },
    { unreadable: "not in its shape" },
    "spot: Claude Code から読み取れない訳が届きました: not in its shape",
    [1],
  ],
])(
  "Given a passage of two blocks of which one came, when the reply %s, then the one that came stays, the other shows as written, the user is told why, and it alone goes again on a page opened anew",
  async (way, came, ended, why, again) => {
    const file = fileOf(PAIR, `docs/${way}.md`);
    const told = (await notices()).length;
    const translation = translationOfFile(file);
    await sent();
    await name();
    await part(0, came);
    await end(0, ended);
    const read = [readIn(translation, PAIR), translation?.isComing(), await toldSince(told)];
    const anew = await openPage();
    anew.translationOfFile(file);
    expect([read, await sent()]).toEqual([
      [PAIR.map((__, id) => (id === came.id ? came.text : undefined)), false, [why]],
      [["sonnet", again, NAMES]],
    ]);
  },
);

test("Given a paragraph that a hard line break parts, when one of its lines comes, then it shows beside the other as written, and the paragraph goes again on a page opened anew until both came", async () => {
  const text = "It keeps notes.<br>It ends.";
  const file: FileProse = {
    path: "README.md",
    form: "markdown",
    blocks: [{ id: 0, text, lines: ["It keeps notes.", "It ends."] }],
  };
  const page = await openPage();
  const translation = page.translationOfFile(file);
  await sent();
  await name();
  await part(0, { id: 0, text: "メモを残します。" });
  const afterOne = translation?.of(text);
  await end(0, { error: ABORTED });
  const anew = await openPage();
  anew.translationOfFile(file);
  expect([afterOne, translation?.of(text), await sent()]).toEqual([
    "メモを残します。<br>It ends.",
    "メモを残します。<br>It ends.",
    [["sonnet", [0, 1], NAMES]],
  ]);
});

const TRIO = [...PAIR, "The page shows both."];
const FRAGMENT = { id: 1, text: "行を示" };

test("Given a passage of three blocks, when its reply ends whole in a fragment of the second, then the first is kept at once, and the other two show as written and are asked for again by the same names, until that reply gives both", async () => {
  keepNames({ language: "ja", path: "README.md" }, NAMES);
  const page = await openPage();
  const told = (await notices()).length;
  const file = fileOf(TRIO);
  const translation = page.translationOfFile(file);
  const now = () => [readIn(translation, TRIO), translation?.isComing()];
  await sent();
  await part(0, { id: 0, text: "各メモを残します。" }, FRAGMENT);
  await end(0);
  const [again, meanwhile] = [await sent(), now()];
  const onAnotherPage = (await openPage()).translationOfFile(file);
  const goesThere = await sent();
  await part(1, { id: 1, text: "指定箇所は行を示します。" }, { id: 2, text: "両方を表示します。" });
  await end(1);
  expect([
    again,
    meanwhile,
    [onAnotherPage?.of(TRIO[0] ?? ""), goesThere],
    now(),
    await toldSince(told),
  ]).toEqual([
    [["sonnet", [1, 2], NAMES, "again"]],
    [["各メモを残します。", undefined, undefined], true],
    ["各メモを残します。", [["sonnet", [1, 2], NAMES]]],
    [["各メモを残します。", "指定箇所は行を示します。", "両方を表示します。"], false],
    [],
  ]);
});

test("Given blocks asked for again, when that reply too ends whole in a fragment, one block blank, then they stay as written, the user is told so, and they go again only on a page opened anew", async () => {
  const page = await openPage();
  const told = (await notices()).length;
  const file = fileOf(TRIO);
  const translation = page.translationOfFile(file);
  await sent();
  await name();
  await answer(0, 0, "各メモ");
  const again = await sent();
  await part(1, { id: 2, text: " " }, { id: 0, text: "各メモを残します。" }, FRAGMENT);
  await end(1);
  const read = [readIn(translation, TRIO), translation?.isComing(), await toldSince(told)];
  const third = await sent();
  (await openPage()).translationOfFile(file);
  expect([again, read, third, await sent()]).toEqual([
    [["sonnet", [0, 1, 2], "again"]],
    [["各メモを残します。", undefined, undefined], false, [LEFT_OUT]],
    [],
    [["sonnet", [1, 2], NAMES]],
  ]);
});

test.each([
  ["markdown" as const, '"blocks", each an "id" and a "text"'],
  ["source" as const, '"translations", each a "lineNumber", a "prose", and a "translation"'],
])(
  "Given a passage of the form %s, when a part of another shape comes, then the passage stays as written, and the user is told what it must hold",
  async (form, held) => {
    const page = await openPage();
    const [text = ""] = PAIR;
    const translation = page.translationOfFile({ ...fileOf([text]), form });
    await sent();
    await part(0, {});
    expect([
      translation?.of(text),
      translation?.isComing(),
      String((await notices()).at(-1)?.title).split(", not ")[0],
    ]).toEqual([
      undefined,
      false,
      `spot: Claude Code から読み取れない訳が届きました: a passage's translation must be a JSON object of ${held}`,
    ]);
  },
);

test("Given a rendered file mostly in the page's language, when it's translated, then it reads as written, and nothing goes", async () => {
  const translation = translationOfFile(fileOf(["各メモを残します。", "Notes"]));
  expect([translation, await sent()]).toEqual([undefined, []]);
});

/** On a page opened anew, once the file's names came, none among them. */
async function firstPassageSent(file: FileProse) {
  const page = await openPage();
  const told = (await notices()).length;
  const translation = page.translationOfFile(file);
  await sent();
  await name([]);
  return { told, translation };
}

test("Given a passage whose reply gives a heading, a title, and a line of a paragraph back untranslated, beside a cell in Japanese that holds a link and names in English, when they alone are asked for again, and that reply gives the heading back too, nothing for the title, and the paragraph's other line back, then each translation that came stays, and the rest is kept as written with no notice", async () => {
  const heading = "Do you read long reports in the thread?";
  const lines = ["The page shows both.", "It waits for the user."] as const;
  const title = "The Design of Everyday Things";
  const link = "https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/";
  const cell = `[Keyboard interface](${link}) in ARIA Authoring Practices Guide`;
  const cellTranslated = `ARIA Authoring Practices Guide の[キーボード操作](${link})`;
  const texts = [heading, lines.join("<br>"), title, cell];
  const file: FileProse = {
    path: "README.md",
    form: "markdown",
    blocks: [
      { id: 0, text: heading, headingLevel: 2 },
      { id: 1, text: lines.join("<br>"), lines },
      { id: 3, text: title },
      { id: 4, text: cell },
    ],
  };
  const { told, translation } = await firstPassageSent(file);
  await part(
    0,
    { id: 0, text: heading },
    { id: 1, text: "両方を表示します。" },
    { id: 2, text: `${lines[1]} ` },
    { id: 3, text: title },
    { id: 4, text: cellTranslated },
  );
  await end(0);
  const again = await sent();
  await part(
    1,
    { id: 0, text: heading },
    { id: 2, text: "ユーザーを待ちます。" },
    { id: 1, text: lines[0] },
  );
  await end(1);
  const paragraph = "両方を表示します。<br>ユーザーを待ちます。";
  const anew = (await openPage()).translationOfFile(file);
  expect([
    again,
    readIn(translation, texts),
    readIn(anew, texts),
    await toldSince(told),
    await sent(),
  ]).toEqual([
    [["sonnet", [0, 1, 2, 3], "again"]],
    [undefined, paragraph, undefined, cellTranslated],
    [heading, paragraph, title, cellTranslated],
    [],
    [],
  ]);
});

test("Given a heading of an HTML file, when a reply gives it back untranslated in its tag, then it's asked for again", async () => {
  const text = "Do you read long reports in the thread?";
  const blocks = [{ id: 0, text, headingLevel: 2 }];
  await firstPassageSent({ path: "deck.html", form: "html", blocks });
  await answer(0, 0, `<h2>${text}</h2>`);
  expect(await sent()).toEqual([["sonnet", [0], "again"]]);
});

const RUNS = ["// It keeps notes.\nrun();", "// It stops.\n// It ends."];
const CODE: FileProse = {
  path: "src/a.ts",
  form: "source",
  blocks: [
    { id: 1, text: RUNS[0] ?? "" },
    { id: 4, text: RUNS[1] ?? "" },
  ],
};
const KEEPS = { lineNumber: 1, prose: "It keeps notes.", translation: "メモを残します。" };
const STOPS = { lineNumber: 4, prose: "It stops.", translation: "止まります。" };

test("Given a passage of two runs of a code file, when the model writes each piece of their prose, then each line shows as its piece comes", async () => {
  const page = await openPage();
  const translation = page.translationOfFile(CODE);
  await sent();
  await part(0, KEEPS);
  const afterOne = readIn(translation, RUNS);
  await part(0, STOPS);
  expect([afterOne, readIn(translation, RUNS)]).toEqual([
    ["// メモを残します。\nrun();", undefined],
    ["// メモを残します。\nrun();", "// 止まります。\n// It ends."],
  ]);
});

test.each([
  [
    "a piece whose prose its line doesn't hold, then that run alone goes",
    { lineNumber: 5, prose: "It stopped.", translation: "終わります。" },
    [4],
  ],
  [
    "a piece of a line that neither run holds, its prose in several of theirs, then both runs go",
    { lineNumber: 6, prose: "It", translation: "これ" },
    [1, 4],
  ],
  [
    "a second piece of one line's prose, beside another line's number, then that run alone goes",
    { ...STOPS, lineNumber: 5, translation: "やめます。" },
    [4],
  ],
])(
  "Given a passage of two runs of a code file, when its reply gives a piece of each and %s again, and once that reply ends alike, the user is told, each piece that fits reads in its line, and a page opened anew asks for the same",
  async (_, unplaced, again) => {
    const { told, translation } = await firstPassageSent(CODE);
    await part(0, KEEPS, STOPS, unplaced);
    await end(0);
    const second = [await sent(), await toldSince(told)];
    await part(1, STOPS, unplaced);
    await end(1);
    const read = [readIn(translation, RUNS), await toldSince(told), await sent()];
    (await openPage()).translationOfFile(CODE);
    expect([second, read, await sent()]).toEqual([
      [[["sonnet", again, "again"]], []],
      [["// メモを残します。\nrun();", "// 止まります。\n// It ends."], [UNPLACED], []],
      [["sonnet", again, []]],
    ]);
  },
);

test.each([
  [
    "ends with a piece out of its shape, then both runs go",
    { unreadable: "not in its shape" },
    "spot: Claude Code から読み取れない訳が届きました: not in its shape",
    [1, 4],
  ],
  ["breaks off in the second run, then that run alone goes", { error: ABORTED }, ABORTED, [4]],
])(
  "Given a passage of two runs of a code file with a piece of each, when its reply %s again, and only on a page opened anew, while each piece reads in its line, and the user is told",
  async (_, ended, why, again) => {
    const { told, translation } = await firstPassageSent(CODE);
    await part(0, KEEPS, STOPS);
    await end(0, ended);
    const read = [readIn(translation, RUNS), await toldSince(told), await sent()];
    (await openPage()).translationOfFile(CODE);
    expect([read, await sent()]).toEqual([
      [["// メモを残します。\nrun();", "// 止まります。\n// It ends."], [why], []],
      [["sonnet", again, []]],
    ]);
  },
);

const WRAPPED =
  "// It keeps each note that the\n// user wrote, so that they\n// find it on the page.";
const WRAPPED_FILE: FileProse = {
  path: "src/wrapped.ts",
  form: "source",
  blocks: [
    { id: 1, text: "run();" },
    { id: 3, text: WRAPPED },
  ],
};
const TOP = { lineNumber: 3, prose: "It keeps each note that the", translation: "ユーザーの" };
const MIDDLE = { lineNumber: 4, prose: "user wrote, so that they", translation: "メモを残し、" };
const LAST = { lineNumber: 5, prose: "find it on the page.", translation: "ページで探せます。" };
const givenBack = (piece: typeof TOP) => ({ ...piece, translation: piece.prose });
const givenBackInPart = (piece: typeof TOP) => ({
  ...piece,
  translation: piece.prose.split(" ").slice(0, -1).join(" "),
});
const MIDDLE_AS_WRITTEN = "// ユーザーの\n// user wrote, so that they\n// ページで探せます。";

test.each([
  [
    "gives a blank for",
    "gives that line alone",
    [TOP, { ...MIDDLE, translation: " " }, LAST],
    [MIDDLE],
    "// ユーザーの\n// メモを残し、\n// ページで探せます。",
  ],
  [
    "gives nothing for",
    "gives that line and the last anew, but not the first",
    [TOP, LAST],
    [MIDDLE, { ...LAST, translation: "ページで見つかります。" }],
    "// ユーザーの\n// メモを残し、\n// ページで見つかります。",
  ],
  ["gives nothing for", "gives nothing for it either", [TOP, LAST], [TOP, LAST], MIDDLE_AS_WRITTEN],
  [
    "gives back untranslated",
    "gives nothing for it",
    [TOP, givenBack(MIDDLE), LAST],
    [],
    MIDDLE_AS_WRITTEN,
  ],
  [
    "gives back untranslated",
    "gives it back too, beside the first line",
    [TOP, givenBack(MIDDLE), LAST],
    [givenBack(TOP), givenBack(MIDDLE)],
    MIDDLE_AS_WRITTEN,
  ],
  [
    "gives back untranslated in part",
    "gives it back in part too, beside the first line",
    [TOP, givenBackInPart(MIDDLE), LAST],
    [givenBackInPart(TOP), givenBackInPart(MIDDLE)],
    MIDDLE_AS_WRITTEN,
  ],
])(
  "Given a sentence over three lines whose middle one a reply %s, when its run is asked for again, and that reply %s, then no line goes back to the original, and the run is kept with no notice",
  async (_, __, first, second, read) => {
    const { told, translation } = await firstPassageSent(WRAPPED_FILE);
    await part(0, ...first);
    await end(0);
    const again = await sent();
    await part(1, ...second);
    await end(1);
    const anew = (await openPage()).translationOfFile(WRAPPED_FILE);
    expect([
      again,
      translation?.of(WRAPPED),
      anew?.of(WRAPPED),
      await toldSince(told),
      await sent(),
    ]).toEqual([[["sonnet", [3], "again"]], read, read, [], []]);
  },
);

test("Given a line whose translation didn't fit it, when its run is asked for again, and that reply gives nothing for it, then the line shows as written, the user is told, and a page opened anew asks for its run", async () => {
  const { told, translation } = await firstPassageSent(WRAPPED_FILE);
  await part(0, TOP, { ...MIDDLE, prose: "user wrote so that they" }, LAST);
  await end(0);
  await sent();
  await end(1);
  const read = [translation?.of(WRAPPED), await toldSince(told)];
  (await openPage()).translationOfFile(WRAPPED_FILE);
  expect([read, await sent()]).toEqual([[MIDDLE_AS_WRITTEN, [UNPLACED]], [["sonnet", [3], []]]]);
});

test("Given a passage of two runs of a code file, when its reply ends whole with a piece of one alone, beside the number of a line of the other, a blank for a line of code, and a part of a short comment as it was, then a page opened anew shows the piece in the line that holds its prose, and the other run as written, and asks for nothing", async () => {
  const page = await openPage();
  page.translationOfFile(CODE);
  await sent();
  await name([]);
  await part(
    0,
    { ...KEEPS, lineNumber: 5 },
    { lineNumber: 2, prose: "run();", translation: "" },
    { ...STOPS, translation: "stops" },
  );
  await end(0);
  const anew = await openPage();
  const translation = anew.translationOfFile(CODE);
  expect([readIn(translation, RUNS), await sent()]).toEqual([
    ["// メモを残します。\nrun();", RUNS[1]],
    [],
  ]);
});

test("Given a passage of a code file, when its reply breaks off before any piece, then no run of it is kept", async () => {
  const page = await openPage();
  page.translationOfFile(CODE);
  await sent();
  await name([]);
  await end(0, { error: ABORTED });
  const anew = await openPage();
  anew.translationOfFile(CODE);
  expect(await sent()).toEqual([["sonnet", [1, 4], []]]);
});

test("Given two code files, when a piece of each comes that doesn't fit into its file's lines, then the user is told once that those lines show as written", async () => {
  const page = await openPage();
  const told = (await notices()).length;
  const blocks = [{ id: 1, text: "// It stops." }];
  page.translationOfFile({ path: "src/one.ts", form: "source", blocks });
  page.translationOfFile({ path: "src/two.ts", form: "source", blocks });
  await sent();
  const unplaced = { lineNumber: 1, prose: "It stopped.", translation: "止まりました。" };
  await part(0, unplaced);
  await end(0);
  await part(1, { ...unplaced, lineNumber: 2 });
  await end(1);
  await sent();
  await part(2, unplaced);
  await end(2);
  await part(3, unplaced);
  await end(3);
  expect(await toldSince(told)).toEqual([UNPLACED]);
});

test.each([
  [
    "English",
    "Japanese",
    recorded.calls["model.stream, a passage of a JSON file in English into Japanese, by Haiku"],
    [
      "     {",
      '      "id": "N1",',
      '      "about": "モジュールの冒頭",',
      '      "what": "各モジュールは、保守担当者が最初に目にする場所で、そのモジュールだけが決める一つのことを明示していますか？",',
      '      "why": "変更したい振る舞いが一つだけある保守担当者は、本体を読まずに、モジュールの冒頭に書かれた内容から開くべき一つのモジュールを見つけ、そのたった一か所でコードを変更できます。",',
    ],
  ],
  [
    "Japanese",
    "English",
    recorded.calls["model.stream, a passage of a JSON file in Japanese into English, by Haiku"],
    [
      "     {",
      '      "id": "N1",',
      '      "about": "Module opening",',
      '      "what": "Does each module state, in the first place a maintainer sees, one thing that only that module decides?",',
      '      "why": "A maintainer who wants to change one behavior finds the module to open by reading what each module states at its top, without reading the body, and changes the code in that one place.",',
    ],
  ],
])(
  "Given a run of a JSON file in %s, when Haiku's translations of its prose into %s come, then its values read in it, each line's spaces, key, quotes, and comma as written, and a page opened anew asks for nothing",
  async (_, __, { asked: request, chunks, result }, lines) => {
    const { blocks, language } = request;
    restorePreferences({ language: language === "en" ? "en" : "ja", translationModel: "haiku" });
    flush();
    const page = await openPage();
    const file: FileProse = { path: "practice.json", form: "source", blocks };
    const translation = page.translationOfFile(file);
    await sent();
    const partOf = passagePartsOf(request);
    await part(0, ...chunks.flatMap(({ text }) => partOf(text)));
    settleResult(
      idOf("passage", 0),
      passageEnded({ isAnswered: true, text: result.text }, request),
    );
    await shown();
    const read = readIn(
      translation,
      blocks.map(({ text }) => text),
    );
    const anew = await openPage();
    anew.translationOfFile(file);
    expect([read, await sent()]).toEqual([[lines.join("\n")], []]);
  },
);
