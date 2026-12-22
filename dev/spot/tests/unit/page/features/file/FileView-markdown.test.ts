import { asked, bodiesAsked, commandIdAt, replyTimes } from "../../browser";
import { expect, test } from "bun:test";
import { createRouter, memoryHistory } from "@solidjs/router";
import { createComponent } from "@solidjs/web";
import * as v from "valibot";
import { setLanguage } from "../../../../../src/i18n/language";
import { open, settle as settleResult } from "../../../../../src/state/commands";
import FilePage from "../../../../../src/routes/index";
import { after, mount, settleEach } from "../../mount";

let page: HTMLElement | undefined;

// The page asks for the translations of the heading and the paragraph last, in turn.
const FIRST = -2;
const SECOND = -1;

// The diff's blocks differ from the file's, as the page asks for each block's translation once
// while the test's file runs.
const TEXT = "# 見出し\n\n段落です。\n";

const FILE = "/?path=docs%2Fa.md";

// On the page's route, as it shows the file or its diff by the mode that the address names, and the
// rendered file reads the address for its links.
async function show(
  onDiff: boolean,
  results: unknown[],
  translations: number,
): Promise<(onDiff: boolean) => void> {
  setLanguage("en");
  open();
  replyTimes("POST /api/commands, tree", results.length + translations);
  const history = memoryHistory(onDiff ? `${FILE}&mode=pr` : FILE);
  const Router = createRouter({ routes: [{ path: "/", component: FilePage }], history });
  page = await mount(() => createComponent(Router, {}));
  await settleEach(results);
  return (toDiff) => history.set({ value: toDiff ? `${FILE}&mode=pr` : FILE });
}

async function switchTo(
  toDiff: (onDiff: boolean) => void,
  onDiff: boolean,
  results: unknown[],
): Promise<void> {
  replyTimes("POST /api/commands, tree", results.length);
  await after(() => toDiff(onDiff));
  await settleEach(results);
}

const showFile = () => show(false, [{ lines: TEXT.split("\n").slice(0, -1) }], 2);

const toggle = () => page?.querySelector<HTMLElement>('[data-slot="toggle"]') ?? null;

const Translate = v.object({
  command: v.literal("translate"),
  params: v.object({ text: v.string() }),
});

function translations(): string[] {
  return bodiesAsked()
    .map((body) => v.safeParse(Translate, body))
    .flatMap((parsed) => (parsed.success ? [parsed.output.params.text] : []));
}

// So that no translation waits into the next case.
function answer(): void {
  settleResult(commandIdAt(FIRST), { text: "Heading" });
  settleResult(commandIdAt(SECOND), { text: "A paragraph." });
}

test("Given a Markdown file in Japanese picked, when it shows rendered, then it reads as written with translation off, and none of it goes to be translated", async () => {
  await showFile();
  expect([
    page?.querySelector("h1")?.textContent,
    [toggle()?.textContent, toggle()?.getAttribute("aria-pressed")],
    translations(),
  ]).toEqual(["見出し", ["Translate", "false"], []]);
});

test("Given a Markdown file in Japanese shown rendered, when the user turns translation on, then its heading and its paragraph go to be translated", async () => {
  await showFile();
  await after(() => toggle()?.click());
  const now = translations();
  answer();
  expect(now).toEqual(["見出し", "段落です。"]);
});

test("Given a Markdown file translated, when the user switches to its diff, then the diff shows rendered as written with translation off, and none of it goes to be translated", async () => {
  const toDiff = await show(false, [{ lines: ["# 表題", "", "本文です。"] }], 2);
  await after(() => toggle()?.click());
  answer();
  asked.length = 0;
  await switchTo(toDiff, true, [
    { base: "abc123", paths: ["docs/a.md"] },
    {
      diff: "@@ -0,0 +1,3 @@\n+# 差分の表題\n+\n+差分の本文です。\n",
      sides: { old: "", new: "# 差分の表題\n\n差分の本文です。\n" },
    },
  ]);
  expect([
    page?.querySelector("h1")?.textContent,
    [toggle()?.textContent, toggle()?.getAttribute("aria-pressed")],
    translations(),
  ]).toEqual(["差分の表題", ["Translate", "false"], []]);
});

test("Given the diff of a Markdown file translated, when the user switches to the file, then the file shows rendered as written with translation off, and none of it goes to be translated", async () => {
  const toDiff = await show(
    true,
    [
      { base: "abc123", paths: ["docs/a.md"] },
      {
        diff: "@@ -0,0 +1,3 @@\n+# 変更の表題\n+\n+変更の本文です。\n",
        sides: { old: "", new: "# 変更の表題\n\n変更の本文です。\n" },
      },
    ],
    2,
  );
  await after(() => toggle()?.click());
  answer();
  asked.length = 0;
  await switchTo(toDiff, false, [{ lines: ["# ファイルの表題", "", "ファイルの本文です。"] }]);
  expect([
    page?.querySelector("h1")?.textContent,
    [toggle()?.textContent, toggle()?.getAttribute("aria-pressed")],
    translations(),
  ]).toEqual(["ファイルの表題", ["Translate", "false"], []]);
});

const showRewritten = () =>
  show(
    true,
    [
      { base: "abc123", paths: ["docs/a.md"] },
      {
        diff: "@@ -1 +1 @@\n-設定ファイルを読み込みます。\n+設定ファイルを書き込みます。\n",
        sides: { old: "設定ファイルを読み込みます。\n", new: "設定ファイルを書き込みます。\n" },
      },
    ],
    2,
  );

const textsOf = (selector: string) =>
  [...(page?.querySelectorAll(selector) ?? [])].map((element) => element.textContent);

test("Given the diff of a Markdown file whose paragraph changed a word, when it shows rendered, then the paragraph shows once, the old word struck and the new one marked where it stood", async () => {
  await showRewritten();
  expect([textsOf('[data-side="old"]'), textsOf("p del"), textsOf("p ins"), textsOf("p")]).toEqual([
    [],
    ["読み込み"],
    ["書き込み"],
    ["設定ファイルを読み込み書き込みます。"],
  ]);
});

test("Given the diff of a Markdown file whose paragraph changed a word, when the user turns translation on, then the old paragraph shows before the new one, each whole", async () => {
  await showRewritten();
  await after(() => toggle()?.click());
  const english: Record<string, string> = {
    "設定ファイルを読み込みます。": "Reads the settings file.",
    "設定ファイルを書き込みます。": "Writes the settings file.",
  };
  const [first, second] = translations();
  settleResult(commandIdAt(FIRST), { text: english[first ?? ""] });
  settleResult(commandIdAt(SECOND), { text: english[second ?? ""] });
  await after(() => {});
  expect([textsOf('[data-side="old"] p'), textsOf("p ins"), textsOf("p del")]).toEqual([
    ["Reads the settings file."],
    [],
    [],
  ]);
});

test("Given the diff of a Markdown file whose paragraph changed a word, when the user picks the paragraph, then the comment names its line of the new side", async () => {
  await showRewritten();
  await after(() => page?.querySelector<HTMLElement>("[data-start]:has(> p)")?.click());
  expect(page?.querySelector("textarea")?.getAttribute("aria-label")).toBe(
    "Comment on line 1 of the new side",
  );
});

test("Given the diff of a Markdown file whose table changed a cell, when the user turns translation on, then the old table shows before the new one, the cells of each translated", async () => {
  await show(
    true,
    [
      { base: "abc123", paths: ["docs/a.md"] },
      {
        diff: "@@ -1,3 +1,3 @@\n | 機能の説明 |\n | - |\n-| 表を読む |\n+| 表を書く |\n",
        sides: {
          old: "| 機能の説明 |\n| - |\n| 表を読む |\n",
          new: "| 機能の説明 |\n| - |\n| 表を書く |\n",
        },
      },
    ],
    3,
  );
  await after(() => toggle()?.click());
  const english: Record<string, string> = {
    機能の説明: "What it does",
    表を読む: "Reads the table",
    表を書く: "Writes the table",
  };
  const asked = translations();
  asked.forEach((text, index) =>
    settleResult(commandIdAt(index - asked.length), { text: english[text] }),
  );
  await after(() => {});
  expect([textsOf('[data-side="old"] :is(th, td)'), textsOf("th, td")]).toEqual([
    ["What it does", "Reads the table"],
    ["What it does", "Reads the table", "What it does", "Writes the table"],
  ]);
});
