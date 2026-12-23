import { asked, bodiesAsked, commandIdAt, reply, replyTimes, settle } from "../../../browser";
import { expect, test } from "bun:test";
import { createRouter, memoryHistory } from "@solidjs/router";
import { createComponent } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import FileMarkdown from "../../../../../../src/features/kinds/markdown/FileMarkdown";
import { MarkdownSheet } from "../../../../../../src/features/sheet/PickedMarkdown";
import { setLanguage } from "../../../../../../src/i18n/language";
import { open, settle as settleResult } from "../../../../../../src/state/commands";
import type { LineRange } from "../../../../../../src/state/feedback";
import { headingOn, useFileLinks } from "../../../../../../src/state/picked";
import { mount } from "../../../mount";

// Each case passes blocks of its own, since the page asks for each block's translation once while
// it stays open.
function fileOf(heading: string, paragraph: string): string {
  return [`# ${heading}`, "", paragraph, "", "```sh", "tidy --check", "```"].join("\n");
}

// The page asks for the translation of each block in turn.
const FIRST = 0;
const SECOND = 1;
const THIRD = 2;
const FOURTH = 3;

// FileMarkdown reads the address for its links, so it mounts under a router as on the page. A
// function as `text` stands for an edit to the file on the disk reaching the page.
async function show(
  text: string | (() => string),
  translations = 2,
  translated = true,
  onPick: (range: LineRange) => void = () => {},
): Promise<HTMLElement> {
  setLanguage("en");
  flush();
  open();
  replyTimes("POST /api/commands, tree", translations);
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
            onPick,
            translated,
          }),
      },
    ],
    history: memoryHistory("/"),
  });
  return mount(() => createComponent(Router, {}));
}

function translateCommand(text: string): unknown {
  return { command: "translate", params: { text, language: "en", form: "markdown" } };
}

function shownBy(sheet: HTMLElement, selector: string): Array<[string | null, string]> {
  return [...sheet.querySelectorAll<HTMLElement>(selector)].map((element) => [
    element.closest("[data-line]")?.getAttribute("data-line") ?? null,
    element.textContent ?? "",
  ]);
}

test("Given a Markdown file in Japanese on a page in English with translation off, when it opens, then its blocks show as written, and the page asks for no translation", async () => {
  const sheet = await show(fileOf("原文", "そのまま読みます。"), 0, false);
  expect([shownBy(sheet, "h1"), shownBy(sheet, "p"), asked]).toEqual([
    [["1", "原文"]],
    [["3", "そのまま読みます。"]],
    [],
  ]);
});

test("Given a Markdown file in Japanese on a page in English, when it opens, then its blocks show as written, and the page asks for the translation of its heading and its paragraph alone", async () => {
  const sheet = await show(fileOf("見出し", "`tidy` を**今**実行します。"));
  const shown = [shownBy(sheet, "h1"), shownBy(sheet, "p")];
  const params = bodiesAsked();
  // So that no command waits into the next case.
  settleResult(commandIdAt(FIRST), { text: "Heading" });
  settleResult(commandIdAt(SECOND), { text: "Run `tidy` **now**." });
  await settle();
  expect([shown, params]).toEqual([
    [[["1", "見出し"]], [["3", "tidy を今実行します。"]]],
    [translateCommand("見出し"), translateCommand("`tidy` を**今**実行します。")],
  ]);
});

test("Given the translations of a Markdown file's heading and paragraph, when they come, then each block shows its translation, marks rendered, on the lines it comes from, and the code stays as written", async () => {
  const sheet = await show(fileOf("始め方", "`tidy` を**すぐ**実行します。"));
  settleResult(commandIdAt(FIRST), { text: "Heading" });
  settleResult(commandIdAt(SECOND), { text: "Run `tidy` **now**." });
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
  settleResult(commandIdAt(FIRST), { text: "Check it" });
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
    4,
  );
  settleResult(commandIdAt(FIRST), { text: "Guide" });
  settleResult(commandIdAt(SECOND), { text: "Two[^b] and one[^a] of [the guide][guide]." });
  settleResult(commandIdAt(THIRD), { text: "The first." });
  settleResult(commandIdAt(FOURTH), { text: "The second." });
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

test("Given the translation of an alert's first paragraph, when it comes, then the paragraph shows its translation, and the page asked for its words without the line that names the alert", async () => {
  const sheet = await show("> [!NOTE]\n> 先に読んでください。");
  const params = bodiesAsked();
  settleResult(commandIdAt(FIRST), { text: "Read this first." });
  await settle();
  flush();
  expect([params, shownBy(sheet, "p")]).toEqual([
    [translateCommand("先に読んでください。")],
    [
      [null, "Note"],
      ["1", "Read this first."],
    ],
  ]);
});

test("Given a Markdown file in English on a page in English, when it opens, then its blocks show as written, and the page asks for no translation", async () => {
  const sheet = await show(fileOf("Getting started", "Run `tidy` **now**."), 0);
  expect([shownBy(sheet, "h1"), shownBy(sheet, "p"), asked]).toEqual([
    [["1", "Getting started"]],
    [["3", "Run tidy now."]],
    [],
  ]);
});

test("Given a Markdown file in Japanese whose paragraph holds an emoji's shortcode, when the emoji come, then the page has asked for the paragraph's translation once, as written", async () => {
  const sheet = await show(fileOf("お祝い", "できました :tada:"));
  await settle();
  flush();
  const params = bodiesAsked();
  settleResult(commandIdAt(FIRST), { text: "Celebration" });
  settleResult(commandIdAt(SECOND), { text: "It's done :tada:" });
  await settle();
  flush();
  expect([params, shownBy(sheet, "p")]).toEqual([
    [translateCommand("お祝い"), translateCommand("できました :tada:")],
    [["3", "It's done 🎉"]],
  ]);
});

test("Given a Markdown file in Japanese with a code block, a diagram, and a formula, when it opens, then the page asks for the translation of its paragraph alone, and each line of the code shows character for character as written", async () => {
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
    ].join("\n"),
    1,
  );
  const params = bodiesAsked();
  settleResult(commandIdAt(FIRST), { text: "A paragraph." });
  await settle();
  flush();
  expect([params, shownBy(sheet, "pre code [data-line] > :not(button)")]).toEqual([
    [translateCommand("段落です。")],
    [
      ["4", code[0]],
      ["5", code[1]],
      ["6", code[2]],
    ],
  ]);
});

test("Given a table in Japanese, when it opens, then the page asks for the translation of each cell that holds prose alone, and each cell shows its translation, marks rendered, on its own line, the table's shape as written", async () => {
  const sheet = await show(
    ["| 項目 | 数 |", "| :-- | --: |", "| `tidy` を**今**使う | 12 |", "| `tidy` | ✓ |"].join("\n"),
    3,
  );
  const params = bodiesAsked();
  settleResult(commandIdAt(FIRST), { text: "Item" });
  settleResult(commandIdAt(SECOND), { text: "Count" });
  settleResult(commandIdAt(THIRD), { text: "Use `tidy` **now**" });
  await settle();
  flush();
  expect([
    params,
    [...sheet.querySelectorAll("tr")].map((row) =>
      [...row.children].map((cell) => [cell.tagName, cell.getAttribute("align"), cell.textContent]),
    ),
    shownBy(sheet, "td strong"),
    shownBy(sheet, "td code"),
  ]).toEqual([
    [translateCommand("項目"), translateCommand("数"), translateCommand("`tidy` を**今**使う")],
    [
      [
        ["TH", "left", "Item"],
        ["TH", "right", "Count"],
      ],
      [
        ["TD", "left", "Use tidy now"],
        ["TD", "right", "12"],
      ],
      [
        ["TD", "left", "tidy"],
        ["TD", "right", "✓"],
      ],
    ],
    [["3", "now"]],
    [
      ["3", "tidy"],
      ["4", "tidy"],
    ],
  ]);
});

test("Given a cell that holds a list in raw HTML, when its translation comes, then the cell shows the list translated", async () => {
  const sheet = await show("| <ul><li>一つ目の項目</li></ul> |\n| - |", 1);
  settleResult(commandIdAt(FIRST), { text: "<ul><li>The first item</li></ul>" });
  await settle();
  flush();
  expect(shownBy(sheet, "th ul > li")).toEqual([["1", "The first item"]]);
});

test("Given a table translated, when the user picks a cell, then the pick names the cell's line, its column, and its words as written", async () => {
  const picks: LineRange[] = [];
  const sheet = await show("| 名前の列 |\n| - |\n| 値の欄 |", 2, true, (range) =>
    picks.push(range),
  );
  settleResult(commandIdAt(FIRST), { text: "Name" });
  settleResult(commandIdAt(SECOND), { text: "Value" });
  await settle();
  flush();
  const shown = shownBy(sheet, "td");
  sheet.querySelector<HTMLElement>("td [data-start]")?.click();
  expect([shown.map(([, text]) => text), picks]).toEqual([
    ["Value"],
    [{ start: 3, end: 3, cell: { column: 1, header: "名前の列", text: "値の欄" } }],
  ]);
});

test("Given the translation of a paragraph that reads as a list, when it comes, then the paragraph shows the translation's text as it stands, on the lines it comes from", async () => {
  const sheet = await show(fileOf("手順", "まず確認します。"));
  settleResult(commandIdAt(FIRST), { text: "Steps" });
  settleResult(commandIdAt(SECOND), { text: "1. Check it first." });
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
  settleResult(commandIdAt(FIRST), { text: "Editing" });
  settleResult(commandIdAt(SECOND), { text: "The paragraph before." });
  await settle();
  flush();
  asked.length = 0;
  reply("POST /api/commands, tree");
  setText(fileOf("編集", "書き直した段落です。"));
  flush();
  await settle();
  const params = bodiesAsked();
  const shown = [shownBy(sheet, "h1"), shownBy(sheet, "p")];
  settleResult(commandIdAt(THIRD), { text: "The paragraph rewritten." });
  await settle();
  flush();
  expect([params, shown, shownBy(sheet, "p")]).toEqual([
    [translateCommand("書き直した段落です。")],
    [[["1", "Editing"]], [["3", "書き直した段落です。"]]],
    [["3", "The paragraph rewritten."]],
  ]);
});

test("Given a link to a heading of a file followed, when the file's sheet shows, then the page scrolls the heading to the top, and no heading waits", async () => {
  const scrolledTo: string[] = [];
  const scrollIntoView = HTMLElement.prototype.scrollIntoView;
  HTMLElement.prototype.scrollIntoView = function (this: HTMLElement) {
    scrolledTo.push(this.id);
  };
  let links: ReturnType<typeof useFileLinks> | undefined;
  const Router = createRouter({
    routes: [
      {
        path: "/",
        component: () => {
          links = useFileLinks();
          const heading = document.createElement("h2");
          heading.id = "user-content-intro";
          return createComponent(MarkdownSheet, { path: "docs/a.md", children: heading });
        },
      },
    ],
    history: memoryHistory("/"),
  });
  await mount(() => createComponent(Router, {}));
  links?.open("docs/a.md", "intro");
  flush();
  await settle();
  HTMLElement.prototype.scrollIntoView = scrollIntoView;
  expect([scrolledTo, headingOn("docs/a.md")]).toEqual([["user-content-intro"], undefined]);
});
