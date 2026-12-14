import { asked, bodiesAsked, commandIdAt, replyTimes, settle } from "../../../browser";
import { expect, test } from "bun:test";
import { createComponent } from "@solidjs/web";
import { flush } from "solid-js";
import FileText from "../../../../../../src/features/kinds/text/FileText";
import { setLanguage } from "../../../../../../src/i18n/language";
import type { LineRange } from "../../../../../../src/state/feedback";
import { open, settle as settleResult } from "../../../../../../src/state/commands";
import { mount } from "../../../mount";

// The page asks for the translation of each paragraph in turn.
const FIRST = 0;
const SECOND = 1;

async function show(
  lines: string[],
  paragraphs: number,
  onPick: (range: LineRange) => void = () => {},
): Promise<HTMLElement> {
  setLanguage("en");
  flush();
  open();
  replyTimes("POST /api/commands, tree", paragraphs);
  return mount(() =>
    createComponent(FileText, { path: "docs/notes.txt", lines, selected: undefined, onPick }),
  );
}

function paragraphsOf(sheet: HTMLElement): Array<[string | null, string]> {
  return [...sheet.querySelectorAll<HTMLElement>("p")].map((element) => [
    element.closest("[data-line]")?.getAttribute("data-line") ?? null,
    element.textContent ?? "",
  ]);
}

test("Given a plain-text file in Japanese on a page in English, when it opens, then its paragraphs show as written, and the page asks for the translation of each", async () => {
  const sheet = await show(["一行目と", "二行目です。", "", "次の段落です。"], 2);
  const shown = paragraphsOf(sheet);
  const params = bodiesAsked();
  // So that no command waits into the next case.
  settleResult(commandIdAt(FIRST), { text: "The first line and\nthe second." });
  settleResult(commandIdAt(SECOND), { text: "The next paragraph." });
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
  const sheet = await show(["最初の段落です。", "", "二つ目の段落です。"], 2);
  settleResult(commandIdAt(FIRST), { text: "The first paragraph." });
  settleResult(commandIdAt(SECOND), { text: "The second paragraph." });
  await settle();
  flush();
  expect(paragraphsOf(sheet)).toEqual([
    ["1", "The first paragraph."],
    ["3", "The second paragraph."],
  ]);
});

test("Given a plain-text file in English on a page in English, when it opens, then its paragraphs show as written, and the page asks for no translation", async () => {
  const sheet = await show(["Read it as written."], 0);
  expect([paragraphsOf(sheet), asked]).toEqual([[["1", "Read it as written."]], []]);
});

test("Given a plain-text file of blank lines alone, when it opens, then the page says that the file is empty", async () => {
  const sheet = await show(["", ""], 0);
  expect([sheet.querySelector("[data-line]"), sheet.textContent]).toEqual([
    null,
    "This file is empty.",
  ]);
});

test("Given a plain-text file open, when a paragraph is pressed, then the pick names the lines it comes from", async () => {
  const picks: LineRange[] = [];
  const sheet = await show(["Its first line,", "and its second.", "", "Another."], 0, (range) =>
    picks.push(range),
  );
  sheet.querySelector<HTMLElement>('[data-line="1"] p')?.click();
  expect(picks).toEqual([{ start: 1, end: 2 }]);
});
