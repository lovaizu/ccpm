// How the page shows a plain-text file's prose in the page's language, put together: the rendered
// file asks for each paragraph's translation, and shows it where the paragraph was, each paragraph
// keeping the lines of the source that it comes from.
import { asked, replyWithId, settle } from "../../browser";
import { expect, test } from "bun:test";
import { createComponent } from "@solidjs/web";
import { flush } from "solid-js";
import FileText from "../../../../../src/features/file/FileText";
import { setLanguage } from "../../../../../src/i18n/language";
import type { LineRange } from "../../../../../src/state/feedback";
import { open, settle as settleResult } from "../../../../../src/state/commands";
import { mount } from "./mount";

// The ids that the server gives the commands of the first and the second paragraph's translations.
const FIRST = "00000000-0000-4000-8000-000000000001";
const SECOND = "00000000-0000-4000-8000-000000000002";

// Mounts the file docs/notes.txt of `lines` rendered, in English, the commands that it asks for
// given the ids `ids`, in order, each pick going to `onPick`.
async function show(
  lines: string[],
  ids: string[],
  onPick: (range: LineRange) => void = () => {},
): Promise<HTMLElement> {
  setLanguage("en");
  flush();
  open();
  for (const id of ids) replyWithId("POST /api/commands, tree", id);
  return mount(() =>
    createComponent(FileText, { path: "docs/notes.txt", lines, selected: undefined, onPick }),
  );
}

// The text of each paragraph of `sheet`, in order, with the line it comes from.
function paragraphsOf(sheet: HTMLElement): Array<[string | null, string]> {
  return [...sheet.querySelectorAll<HTMLElement>("p")].map((element) => [
    element.closest("[data-line]")?.getAttribute("data-line") ?? null,
    element.textContent ?? "",
  ]);
}

test("Given a plain-text file in Japanese on a page in English, when it opens, then its paragraphs show as written, and the page asks for the translation of each", async () => {
  const sheet = await show(["一行目と", "二行目です。", "", "次の段落です。"], [FIRST, SECOND]);
  const shown = paragraphsOf(sheet);
  const params = asked.map(({ body }) => JSON.parse(body ?? "{}"));
  // The page's commands get their results, so that none waits into the next case.
  settleResult(FIRST, { text: "The first line and\nthe second." });
  settleResult(SECOND, { text: "The next paragraph." });
  await settle();
  expect([shown, params]).toEqual([
    [
      ["1", "一行目と\n二行目です。"],
      ["4", "次の段落です。"],
    ],
    [
      {
        command: "translate",
        params: { text: "一行目と\n二行目です。", language: "en", form: "text" },
      },
      { command: "translate", params: { text: "次の段落です。", language: "en", form: "text" } },
    ],
  ]);
});

test("Given the translations of a plain-text file's paragraphs, when they come, then each paragraph shows its translation on the lines it comes from", async () => {
  const sheet = await show(["最初の段落です。", "", "二つ目の段落です。"], [FIRST, SECOND]);
  settleResult(FIRST, { text: "The first paragraph." });
  settleResult(SECOND, { text: "The second paragraph." });
  await settle();
  flush();
  expect(paragraphsOf(sheet)).toEqual([
    ["1", "The first paragraph."],
    ["3", "The second paragraph."],
  ]);
});

test("Given a plain-text file in English on a page in English, when it opens, then its paragraphs show as written, and the page asks for no translation", async () => {
  const sheet = await show(["Read it as written."], []);
  expect([paragraphsOf(sheet), asked]).toEqual([[["1", "Read it as written."]], []]);
});

test("Given a plain-text file of blank lines alone, when it opens, then the page says that the file is empty", async () => {
  const sheet = await show(["", ""], []);
  expect([sheet.querySelector("[data-line]"), sheet.textContent]).toEqual([
    null,
    "This file is empty.",
  ]);
});

test("Given a plain-text file open, when a paragraph is pressed, then the pick names the lines it comes from", async () => {
  const picks: LineRange[] = [];
  const sheet = await show(["Its first line,", "and its second.", "", "Another."], [], (range) =>
    picks.push(range),
  );
  sheet.querySelector<HTMLElement>('[data-line="1"] p')?.click();
  expect(picks).toEqual([{ start: 1, end: 2 }]);
});
