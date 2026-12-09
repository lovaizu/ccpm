// How the page shows a Markdown file's prose in the page's language, put together: the rendered
// file asks for each block's translation, and shows it where the block's words were, while its code
// stays as written and each block keeps the lines of the source that it comes from.
import { asked, replyWithId, settle } from "../../browser";
import { expect, test } from "bun:test";
import { createRouter, memoryHistory } from "@solidjs/router";
import { createComponent } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import FileMarkdown from "../../../../../src/features/file/FileMarkdown";
import { setLanguage } from "../../../../../src/i18n/language";
import { open, settle as settleResult } from "../../../../../src/state/commands";
import { mount } from "./mount";

// A file in Japanese of the heading `heading`, the paragraph `paragraph`, and a code block, as each
// case reads blocks of its own, since the page asks for each block's translation once while it
// stays open.
function fileOf(heading: string, paragraph: string): string {
  return [`# ${heading}`, "", paragraph, "", "```sh", "tidy --check", "```"].join("\n");
}

// The ids that the server gives the commands of the heading's and the paragraph's translations.
const HEADING = "00000000-0000-4000-8000-000000000001";
const PARAGRAPH = "00000000-0000-4000-8000-000000000002";
// The ids of the commands of the translations of the paragraphs of two footnotes, which come after
// the file's own blocks.
const FIRST_NOTE = "00000000-0000-4000-8000-000000000003";
const SECOND_NOTE = "00000000-0000-4000-8000-000000000004";

// Mounts the file docs/a.md of `text` rendered, as the page mounts it under its router, in English,
// the commands that it asks for given the ids `ids`, in order. Where `text` is a function, the file
// changes as it does, as an edit to the file on the disk reaches the page.
async function show(
  text: string | (() => string),
  ids = [HEADING, PARAGRAPH],
): Promise<HTMLElement> {
  setLanguage("en");
  flush();
  open();
  for (const id of ids) replyWithId("POST /api/commands, tree", id);
  const Router = createRouter({
    routes: [
      {
        path: "/",
        component: () =>
          createComponent(FileMarkdown, {
            path: "docs/a.md",
            get text() {
              return typeof text === "string" ? text : text();
            },
            selected: undefined,
            onPick: () => {},
          }),
      },
    ],
    history: memoryHistory("/"),
  });
  return mount(() => createComponent(Router, {}));
}

// The text of each element of `sheet` that `selector` finds, in order, with the line it comes from.
function shownBy(sheet: HTMLElement, selector: string): Array<[string | null, string]> {
  return [...sheet.querySelectorAll<HTMLElement>(selector)].map((element) => [
    element.closest("[data-line]")?.getAttribute("data-line") ?? null,
    element.textContent ?? "",
  ]);
}

test("Given a Markdown file in Japanese on a page in English, when it opens, then its blocks show as written, and the page asks for the translation of its heading and its paragraph alone", async () => {
  const sheet = await show(fileOf("見出し", "`tidy` を**今**実行します。"));
  const shown = [shownBy(sheet, "h1"), shownBy(sheet, "p")];
  const params = asked.map(({ body }) => JSON.parse(body ?? "{}"));
  // The page's commands get their results, so that none waits into the next case.
  settleResult(HEADING, { text: "Heading" });
  settleResult(PARAGRAPH, { text: "Run `tidy` **now**." });
  await settle();
  expect([shown, params]).toEqual([
    [[["1", "見出し"]], [["3", "tidy を今実行します。"]]],
    [
      { command: "translate", params: { text: "見出し", language: "en", form: "markdown" } },
      {
        command: "translate",
        params: { text: "`tidy` を**今**実行します。", language: "en", form: "markdown" },
      },
    ],
  ]);
});

test("Given the translations of a Markdown file's heading and paragraph, when they come, then each block shows its translation, marks rendered, on the lines it comes from, and the code stays as written", async () => {
  const sheet = await show(fileOf("始め方", "`tidy` を**すぐ**実行します。"));
  settleResult(HEADING, { text: "Heading" });
  settleResult(PARAGRAPH, { text: "Run `tidy` **now**." });
  await settle();
  flush();
  expect([
    shownBy(sheet, "h1"),
    shownBy(sheet, "p"),
    shownBy(sheet, "p strong"),
    shownBy(sheet, "p code"),
    sheet.textContent?.includes("tidy --check"),
  ]).toEqual([[["1", "Heading"]], [["3", "Run tidy now."]], [["3", "now"]], [["3", "tidy"]], true]);
});

test("Given the translation of a task of a list, when it comes, then the task's box stays before its translation", async () => {
  const sheet = await show("- [x] 確認する");
  settleResult(HEADING, { text: "Check it" });
  await settle();
  flush();
  expect([
    shownBy(sheet, "li p"),
    sheet.querySelector<HTMLInputElement>("li p > input:first-child")?.checked,
  ]).toEqual([[["1", " Check it"]], true]);
});

test("Given the translation of a paragraph with a reference link and the file's footnote marks in another order, when it comes, then the link leads where the file defines it, and each mark shows the number that the file gives its footnote", async () => {
  const sheet = await show(
    [
      "# 案内",
      "",
      "[手引き][guide]の一[^a]と二[^b]。",
      "",
      "[guide]: https://example.com/guide",
      "",
      "[^a]: 一つ目。",
      "",
      "[^b]: 二つ目。",
    ].join("\n"),
    [HEADING, PARAGRAPH, FIRST_NOTE, SECOND_NOTE],
  );
  settleResult(HEADING, { text: "Guide" });
  settleResult(PARAGRAPH, { text: "Two[^b] and one[^a] of [the guide][guide]." });
  settleResult(FIRST_NOTE, { text: "The first." });
  settleResult(SECOND_NOTE, { text: "The second." });
  await settle();
  flush();
  const paragraph = sheet.querySelector<HTMLElement>('p[data-line="3"], [data-line="3"] p');
  expect([
    paragraph?.textContent,
    [...(paragraph?.querySelectorAll("a") ?? [])].map((link) => [
      link.textContent,
      link.getAttribute("href"),
      link.id,
    ]),
  ]).toEqual([
    "Two2 and one1 of the guide.",
    [
      ["2", "#fn-b", "user-content-fnref-b"],
      ["1", "#fn-a", "user-content-fnref-a"],
      ["the guide", "https://example.com/guide", ""],
    ],
  ]);
});

test("Given a Markdown file in English on a page in English, when it opens, then its blocks show as written, and the page asks for no translation", async () => {
  const sheet = await show(fileOf("Getting started", "Run `tidy` **now**."), []);
  expect([shownBy(sheet, "h1"), shownBy(sheet, "p"), asked]).toEqual([
    [["1", "Getting started"]],
    [["3", "Run tidy now."]],
    [],
  ]);
});

test("Given a Markdown file in Japanese whose paragraph holds an emoji's shortcode, when the emoji come, then the page has asked for the paragraph's translation once, as written", async () => {
  const sheet = await show(fileOf("お祝い", "できました :tada:"));
  // The emoji come as the page settles.
  await settle();
  flush();
  const params = asked.map(({ body }) => JSON.parse(body ?? "{}"));
  settleResult(HEADING, { text: "Celebration" });
  settleResult(PARAGRAPH, { text: "It's done :tada:" });
  await settle();
  flush();
  expect([params, shownBy(sheet, "p")]).toEqual([
    [
      { command: "translate", params: { text: "お祝い", language: "en", form: "markdown" } },
      {
        command: "translate",
        params: { text: "できました :tada:", language: "en", form: "markdown" },
      },
    ],
    [["3", "It's done 🎉"]],
  ]);
});

test("Given a Markdown file in Japanese with a code block, a diagram, a formula, and a table, when it opens, then the page asks for the translation of its paragraph alone, and each line of the code shows character for character as written", async () => {
  const code = ["# 設定を読む", "if 有効:", "    実行する()  # 今すぐ"];
  const sheet = await show(
    [
      "段落です。",
      "",
      "```python",
      ...code,
      "```",
      "",
      "```mermaid",
      "flowchart LR",
      "  開始 --> 終了",
      "```",
      "",
      "$$",
      "x^2",
      "$$",
      "",
      "| 列 |",
      "| - |",
      "| 値 |",
    ].join("\n"),
    [HEADING],
  );
  const params = asked.map(({ body }) => JSON.parse(body ?? "{}"));
  settleResult(HEADING, { text: "A paragraph." });
  await settle();
  flush();
  expect([
    params,
    shownBy(sheet, "pre code [data-line] > :not(button)"),
    shownBy(sheet, "td"),
  ]).toEqual([
    [{ command: "translate", params: { text: "段落です。", language: "en", form: "markdown" } }],
    [
      ["4", code[0]],
      ["5", code[1]],
      ["6", code[2]],
    ],
    [["18", "値"]],
  ]);
});

test("Given the translation of a paragraph that reads as a list, when it comes, then the paragraph shows the translation's text as it stands, on the lines it comes from", async () => {
  const sheet = await show(fileOf("手順", "まず確認します。"));
  settleResult(HEADING, { text: "Steps" });
  settleResult(PARAGRAPH, { text: "1. Check it first." });
  await settle();
  flush();
  expect([shownBy(sheet, "p"), sheet.querySelector("ol")]).toEqual([
    [["3", "1. Check it first."]],
    null,
  ]);
});

test("Given a Markdown file in Japanese whose translations have come, when one of its paragraphs is edited, then the page asks for the translation of that paragraph alone, and each block left as it was shows its translation at once", async () => {
  const [text, setText] = createSignal(fileOf("編集", "前の段落です。"));
  const sheet = await show(text);
  settleResult(HEADING, { text: "Editing" });
  settleResult(PARAGRAPH, { text: "The paragraph before." });
  await settle();
  flush();
  asked.length = 0;
  replyWithId("POST /api/commands, tree", FIRST_NOTE);
  setText(fileOf("編集", "書き直した段落です。"));
  flush();
  await settle();
  const params = asked.map(({ body }) => JSON.parse(body ?? "{}"));
  const shown = [shownBy(sheet, "h1"), shownBy(sheet, "p")];
  settleResult(FIRST_NOTE, { text: "The paragraph rewritten." });
  await settle();
  flush();
  expect([params, shown, shownBy(sheet, "p")]).toEqual([
    [
      {
        command: "translate",
        params: { text: "書き直した段落です。", language: "en", form: "markdown" },
      },
    ],
    [[["1", "Editing"]], [["3", "書き直した段落です。"]]],
    [["3", "The paragraph rewritten."]],
  ]);
});
