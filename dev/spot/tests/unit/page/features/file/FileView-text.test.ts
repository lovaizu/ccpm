// How the page shows a plain-text file picked: rendered by paragraphs, its prose in the page's
// language, or as its source lines once the user switches it to Source, which stay as written.
import { asked, idOf, reply, replyWithId, settle } from "../../browser";
import { expect, test } from "bun:test";
import { createComponent } from "@solidjs/web";
import { flush } from "solid-js";
import FileView from "../../../../../src/features/file/FileView";
import { setLanguage } from "../../../../../src/i18n/language";
import { open, settle as settleResult } from "../../../../../src/state/commands";
import { choose, mount } from "./mount";

// The page that each test mounts, which goes once it ends, as mount() of mount.ts says.
let page: HTMLElement | undefined;

// Lets the page settle after `act`.
async function after(act: () => void): Promise<void> {
  act();
  flush();
  await settle();
  flush();
}

// The id that the server gives the command of a paragraph's translation.
const PARAGRAPH = "00000000-0000-4000-8000-000000000001";

// Mounts the page in English with docs/notes.txt picked, its lines `lines` as the server gives
// them, the commands that it asks for after the file given the ids `ids`, in order.
async function showNotes(lines: string[], ids: string[] = []): Promise<void> {
  setLanguage("en");
  open();
  reply("POST /api/commands, tree");
  for (const id of ids) replyWithId("POST /api/commands, tree", id);
  page = await mount(() =>
    createComponent(FileView, { path: "docs/notes.txt", onDiff: false, onClose: () => {} }),
  );
  settleResult(idOf("POST /api/commands, tree"), { lines });
  await after(() => {});
}

test("Given a plain-text file picked, when the page shows it, then each paragraph shows on the lines it comes from, below a header with the view on Rendered", async () => {
  await showNotes(["Its first line,", "and its second.", "", "Another."]);
  expect({
    paragraphs: [...(page?.querySelectorAll<HTMLElement>("[data-line] p") ?? [])].map((each) => [
      each.closest("[data-line]")?.getAttribute("data-line"),
      each.textContent,
    ]),
    view: page?.querySelector('[role="radio"][aria-checked="true"]')?.textContent,
    asked: asked.map((each) => JSON.parse(each.body ?? "{}").command),
  }).toEqual({
    paragraphs: [
      ["1", "Its first line,\nand its second."],
      ["4", "Another."],
    ],
    view: "Rendered",
    asked: ["file"],
  });
});

test("Given a plain-text file in Japanese shown, when the user switches it to Source, then its lines show as written, and none of them goes to be translated", async () => {
  await showNotes(["日本語の段落です。"], [PARAGRAPH]);
  // The translation that the rendered view asked for comes, so that none waits into the next case.
  settleResult(PARAGRAPH, { text: "A paragraph in Japanese." });
  asked.length = 0;
  await after(() => choose(page, "Source"));
  // The line shows its number, then its text.
  expect([
    page?.querySelector("li")?.textContent,
    page?.querySelector("[data-line] p"),
    asked,
  ]).toEqual(["1日本語の段落です。", null, []]);
});
