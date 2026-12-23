import { settle } from "../../../browser";
import { expect, test } from "bun:test";
import { createRouter, memoryHistory } from "@solidjs/router";
import { createComponent } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import FileMarkdown from "../../../../../../src/features/kinds/markdown/FileMarkdown";
import { MarkdownSheet } from "../../../../../../src/features/sheet/PickedMarkdown";
import { setLanguage } from "../../../../../../src/i18n/language";
import type { LineRange } from "../../../../../../src/state/feedback";
import { headingOn, useFileLinks } from "../../../../../../src/state/picked";
import { mount } from "../../../mount";

function fileOf(heading: string, paragraph: string): string {
  return [`# ${heading}`, "", paragraph, "", "```sh", "tidy --check", "```"].join("\n");
}

type Translations = Readonly<Record<string, string>>;

// FileMarkdown reads the address for its links, so it mounts under a router as on the page.
// `translations` are by each block's text, and `come` stands for more of them on their way.
async function show(
  text: string,
  translations?: Translations,
  onPick: (range: LineRange) => void = () => {},
): Promise<{ sheet: HTMLElement; come: (more: Translations) => void }> {
  setLanguage("en");
  flush();
  const [come, setCome] = createSignal(translations);
  const Router = createRouter({
    routes: [
      {
        path: "/",
        component: () =>
          createComponent(FileMarkdown, {
            path: "docs/a.md",
            text,
            selected: undefined,
            onPick,
            translated: translations && ((source) => come()?.[source]),
          }),
      },
    ],
    history: memoryHistory("/"),
  });
  const sheet = await mount(() => createComponent(Router, {}));
  return {
    sheet,
    come: (more) => {
      setCome(more);
      flush();
    },
  };
}

function shownBy(sheet: HTMLElement, selector: string): Array<[string | null, string]> {
  return [...sheet.querySelectorAll<HTMLElement>(selector)].map((element) => [
    element.closest("[data-line]")?.getAttribute("data-line") ?? null,
    element.textContent ?? "",
  ]);
}

test("Given a Markdown file with translation off, when it opens, then its blocks show as written", async () => {
  const { sheet } = await show(fileOf("原文", "`tidy` を**今**実行します。"));
  expect([shownBy(sheet, "h1"), shownBy(sheet, "p")]).toEqual([
    [["1", "原文"]],
    [["3", "tidy を今実行します。"]],
  ]);
});

test("Given a Markdown file whose heading alone is translated, when the paragraph's translation comes, then the paragraph shows it in place of its words as written", async () => {
  const text = fileOf("見出し", "今実行します。");
  const { sheet, come } = await show(text, { 見出し: "Heading" });
  const before = [shownBy(sheet, "h1"), shownBy(sheet, "p")];
  come({ 見出し: "Heading", "今実行します。": "Run it now." });
  expect([before, shownBy(sheet, "h1"), shownBy(sheet, "p")]).toEqual([
    [[["1", "Heading"]], [["3", "今実行します。"]]],
    [["1", "Heading"]],
    [["3", "Run it now."]],
  ]);
});

test("Given the translations of a Markdown file's heading and paragraph, when they come, then each block shows its translation, marks rendered, on the lines it comes from, and the code stays as written", async () => {
  const { sheet } = await show(fileOf("始め方", "`tidy` を**すぐ**実行します。"), {
    始め方: "Heading",
    "`tidy` を**すぐ**実行します。": "Run `tidy` **now**.",
  });
  expect([
    shownBy(sheet, "h1"),
    shownBy(sheet, "p"),
    shownBy(sheet, "p strong"),
    shownBy(sheet, "p code"),
    sheet.textContent?.includes("tidy --check"),
  ]).toEqual([[["1", "Heading"]], [["3", "Run tidy now."]], [["3", "now"]], [["3", "tidy"]], true]);
});

test("Given a paragraph with a hard line break, when its translation comes with the break's tag, then the translation breaks its line there", async () => {
  const { sheet } = await show("一行目。\\\n二行目。", {
    "一行目。<br>\n二行目。": "Line one.<br>\nLine two.",
  });
  expect([shownBy(sheet, "p"), sheet.querySelectorAll("p br").length]).toEqual([
    [["1", "Line one.\nLine two."]],
    1,
  ]);
});

test("Given the translation of a task of a list, when it comes, then the task's box stays before its translation", async () => {
  const { sheet } = await show("- [x] 確認する", { 確認する: "Check it" });
  expect([
    shownBy(sheet, "li p"),
    sheet.querySelector<HTMLInputElement>("li p > input:first-child")?.checked,
  ]).toEqual([[["1", " Check it"]], true]);
});

test("Given the translation of a paragraph with a reference link and the file's footnote marks in another order, when it comes, then the link leads where the file defines it, and each mark shows the number that the file gives its footnote", async () => {
  const { sheet } = await show(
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
    {
      案内: "Guide",
      "[手引き][guide]の一[^a]と二[^b]。": "Two[^b] and one[^a] of [the guide][guide].",
      "一つ目。": "The first.",
      "二つ目。": "The second.",
    },
  );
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

test("Given the translation of an alert's first paragraph, when it comes, then the paragraph shows its translation, found by its words without the line that names the alert", async () => {
  const { sheet } = await show("> [!NOTE]\n> 先に読んでください。", {
    "先に読んでください。": "Read this first.",
  });
  expect(shownBy(sheet, "p")).toEqual([
    [null, "Note"],
    ["1", "Read this first."],
  ]);
});

test("Given a paragraph translated that holds an emoji's shortcode, when the emoji come, then the translation is still found by the paragraph as written, and shows the emoji", async () => {
  const { sheet } = await show(fileOf("お祝い", "できました :tada:"), {
    "できました :tada:": "It's done :tada:",
  });
  await settle();
  flush();
  expect(shownBy(sheet, "p")).toEqual([["3", "It's done 🎉"]]);
});

test("Given a Markdown file with a code block, when its paragraph is translated, then each line of the code shows character for character as written", async () => {
  const { sheet } = await show(
    [
      "段落です。",
      "",
      "```python",
      "# 設定を読む",
      "if 有効:",
      "    実行する()  # 今すぐ",
      "```",
    ].join("\n"),
    {
      "段落です。": "A paragraph.",
    },
  );
  expect([shownBy(sheet, "p"), shownBy(sheet, "pre code [data-line] > :not(button)")]).toEqual([
    [["1", "A paragraph."]],
    [
      ["4", "# 設定を読む"],
      ["5", "if 有効:"],
      ["6", "    実行する()  # 今すぐ"],
    ],
  ]);
});

test("Given the translations of a table's cells, when they come, then each cell shows its own, marks rendered, on its own line, the table's shape as written", async () => {
  const { sheet } = await show(
    ["| 項目 | 数 |", "| :-- | --: |", "| `tidy` を**今**使う | 12 |", "| `tidy` | ✓ |"].join("\n"),
    { 項目: "Item", 数: "Count", "`tidy` を**今**使う": "Use `tidy` **now**" },
  );
  expect([
    [...sheet.querySelectorAll("tr")].map((row) =>
      [...row.children].map((cell) => [cell.tagName, cell.getAttribute("align"), cell.textContent]),
    ),
    shownBy(sheet, "td strong"),
    shownBy(sheet, "td code"),
  ]).toEqual([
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
  const { sheet } = await show("| <ul><li>一つ目の項目</li></ul> |\n| - |", {
    "<ul><li>一つ目の項目</li></ul>": "<ul><li>The first item</li></ul>",
  });
  expect(shownBy(sheet, "th ul > li")).toEqual([["1", "The first item"]]);
});

test("Given a table translated, when the user picks a cell, then the pick names the cell's line, its column, and its words as written", async () => {
  const picks: LineRange[] = [];
  const { sheet } = await show(
    "| 名前の列 |\n| - |\n| 値の欄 |",
    { 名前の列: "Name", 値の欄: "Value" },
    (range) => picks.push(range),
  );
  const shown = shownBy(sheet, "td");
  sheet.querySelector<HTMLElement>("td [data-start]")?.click();
  expect([shown.map(([, text]) => text), picks]).toEqual([
    ["Value"],
    [{ start: 3, end: 3, cell: { column: 1, header: "名前の列", text: "値の欄" } }],
  ]);
});

test("Given the translation of a paragraph that reads as a list, when it comes, then the paragraph shows the translation's text as it stands, on the lines it comes from", async () => {
  const { sheet } = await show(fileOf("手順", "まず確認します。"), {
    "まず確認します。": "1. Check it first.",
  });
  expect([shownBy(sheet, "p"), sheet.querySelector("ol")]).toEqual([
    [["3", "1. Check it first."]],
    null,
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
