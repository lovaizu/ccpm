// How the page shows a Markdown file's prose in the page's language, put together: the rendered
// file asks for each block's translation, and shows it where the block's words were, while its code
// stays as written and each block keeps the lines of the source that it comes from.
import { asked, replyWithId, settle } from "../../browser";
import { afterEach, expect, test } from "bun:test";
import { createRouter, memoryHistory } from "@solidjs/router";
import { createComponent, render } from "@solidjs/web";
import { flush } from "solid-js";
import FileMarkdown from "../../../../../src/features/file/FileMarkdown";
import { setLanguage } from "../../../../../src/i18n/language";
import { open, settle as settleResult } from "../../../../../src/state/commands";

// A file in Japanese of the heading `heading`, the paragraph `paragraph`, and a code block, as each
// case reads blocks of its own, since the page asks for each block's translation once while it
// stays open.
function fileOf(heading: string, paragraph: string): string {
  return [`# ${heading}`, "", paragraph, "", "```sh", "tidy --check", "```"].join("\n");
}

// The ids that the server gives the commands of the heading's and the paragraph's translations.
const HEADING = "00000000-0000-4000-8000-000000000001";
const PARAGRAPH = "00000000-0000-4000-8000-000000000002";

let page: HTMLElement | undefined;
let dispose: (() => void) | undefined;
afterEach(() => {
  dispose?.();
  page?.remove();
});

// Mounts the file docs/a.md of `text` rendered, as the page mounts it under its router, in English.
async function show(text: string): Promise<HTMLElement> {
  setLanguage("en");
  flush();
  open();
  replyWithId("POST /api/commands, tree", HEADING);
  replyWithId("POST /api/commands, tree", PARAGRAPH);
  const shown = document.createElement("div");
  page = shown;
  document.body.append(shown);
  const Router = createRouter({
    routes: [
      {
        path: "/",
        component: () =>
          createComponent(FileMarkdown, {
            path: "docs/a.md",
            text,
            selected: undefined,
            onPick: () => {},
          }),
      },
    ],
    history: memoryHistory("/"),
  });
  dispose = render(() => createComponent(Router, {}), shown);
  flush();
  await settle();
  return shown;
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
      { command: "translate", params: { text: "見出し", language: "en" } },
      { command: "translate", params: { text: "`tidy` を**今**実行します。", language: "en" } },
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
