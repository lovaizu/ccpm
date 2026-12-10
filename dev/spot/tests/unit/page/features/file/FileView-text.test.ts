// How the page shows a text file picked that isn't code: its lines as written, until the user turns
// translation on, which shows it by paragraphs in the page's language, and as written again once
// they pick another; its diff, and a code file, which have no toggle of translation.
import { asked, idOf, reply, replyWithId, settle } from "../../browser";
import { expect, test } from "bun:test";
import { createComponent } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import FileView from "../../../../../src/features/file/FileView";
import { setLanguage } from "../../../../../src/i18n/language";
import { open, settle as settleResult } from "../../../../../src/state/commands";
import { markChanged } from "../../../../../src/state/files";
import { mount } from "./mount";

// The page that each test mounts, which goes once it ends, as mount() of mount.ts says.
let page: HTMLElement | undefined;

// Lets the page settle after `act`.
async function after(act: () => void): Promise<void> {
  act();
  flush();
  await settle();
  flush();
}

// The ids that the server gives the commands of the first and the second paragraph's translations.
const PARAGRAPH = "00000000-0000-4000-8000-000000000001";
const SECOND = "00000000-0000-4000-8000-000000000002";

// Mounts the page in English with the file at `path` picked, its lines `lines` as the server gives
// them, the commands that it asks for after the file given the ids `ids`, in order.
async function show(path: string, lines: string[], ids: string[] = []): Promise<void> {
  setLanguage("en");
  open();
  reply("POST /api/commands, tree");
  for (const id of ids) replyWithId("POST /api/commands, tree", id);
  page = await mount(() => createComponent(FileView, { path, onDiff: false, onClose: () => {} }));
  settleResult(idOf("POST /api/commands, tree"), { lines });
  await after(() => {});
}

const toggle = () => page?.querySelector<HTMLElement>('[data-slot="toggle"]') ?? null;

// What the file pane shows: each numbered line, each paragraph with the line it comes from, the
// toggle's word and whether it's pressed, whether a switch of the view shows, and each command
// asked.
function shown() {
  return {
    lines: [...(page?.querySelectorAll("li") ?? [])].map((each) => each.textContent),
    paragraphs: [...(page?.querySelectorAll<HTMLElement>("[data-line] p") ?? [])].map((each) => [
      each.closest("[data-line]")?.getAttribute("data-line"),
      each.textContent,
    ]),
    toggle: [toggle()?.textContent, toggle()?.getAttribute("aria-pressed")],
    switch: page?.querySelector('[role="radio"]') !== null,
    asked: asked.map((each) => JSON.parse(each.body ?? "{}")),
  };
}

test.each(["docs/notes.txt", "logs/run.log", "NOTES"])(
  "Given the text file %s in Japanese picked, when the page shows it, then its lines show as written with translation off and no switch of the view, and none goes to be translated",
  async (path) => {
    await show(path, ["一行目と", "二行目です。"]);
    expect(shown()).toEqual({
      lines: ["1一行目と", "2二行目です。"],
      paragraphs: [],
      toggle: ["Translate", "false"],
      switch: false,
      asked: [{ command: "file", params: { path } }],
    });
  },
);

test("Given a text file in Japanese shown, when the user turns translation on, then each paragraph shows on the lines it comes from, and goes to be translated", async () => {
  await show(
    "logs/run.log",
    ["一行目と", "二行目です。", "", "次の段落です。"],
    [PARAGRAPH, SECOND],
  );
  asked.length = 0;
  await after(() => toggle()?.click());
  const now = shown();
  // The translations that the paragraphs asked for come, so that none waits into the next case.
  settleResult(PARAGRAPH, { text: "The first line and\nthe second." });
  settleResult(SECOND, { text: "The next paragraph." });
  expect(now).toEqual({
    lines: [],
    paragraphs: [
      ["1", "一行目と\n二行目です。"],
      ["4", "次の段落です。"],
    ],
    toggle: ["Translate", "true"],
    switch: false,
    asked: [
      {
        command: "translate",
        params: { text: "一行目と\n二行目です。", language: "en", form: "text" },
      },
      { command: "translate", params: { text: "次の段落です。", language: "en", form: "text" } },
    ],
  });
});

test("Given a text file translated, when the user turns translation off, then its lines show as written again", async () => {
  await show("NOTES", ["日本語の段落です。"], [PARAGRAPH]);
  await after(() => toggle()?.click());
  settleResult(PARAGRAPH, { text: "A paragraph in Japanese." });
  await after(() => {});
  await after(() => toggle()?.click());
  expect([shown().lines, shown().paragraphs, shown().toggle]).toEqual([
    ["1日本語の段落です。"],
    [],
    ["Translate", "false"],
  ]);
});

test("Given a code file in Japanese picked, when the page shows it, then it shows its lines with no toggle of translation", async () => {
  await show("src/a.ts", ["// 日本語のコメントです。"]);
  expect([shown().lines, toggle()]).toEqual([["1// 日本語のコメントです。"], null]);
});

test("Given a text file translated, when the user picks another text file, then the other shows its lines as written with translation off, and none of it goes to be translated", async () => {
  setLanguage("en");
  open();
  reply("POST /api/commands, tree");
  replyWithId("POST /api/commands, tree", PARAGRAPH);
  reply("POST /api/commands, tree");
  const [path, setPath] = createSignal("NOTES");
  page = await mount(() =>
    createComponent(FileView, {
      get path() {
        return path();
      },
      onDiff: false,
      onClose: () => {},
    }),
  );
  settleResult(idOf("POST /api/commands, tree"), { lines: ["最初のファイルです。"] });
  await after(() => {});
  await after(() => toggle()?.click());
  settleResult(PARAGRAPH, { text: "The first file." });
  await after(() => {});
  asked.length = 0;
  await after(() => setPath("logs/run.log"));
  settleResult(idOf("POST /api/commands, tree"), { lines: ["別のファイルです。"] });
  await after(() => {});
  expect(shown()).toEqual({
    lines: ["1別のファイルです。"],
    paragraphs: [],
    toggle: ["Translate", "false"],
    switch: false,
    asked: [{ command: "file", params: { path: "logs/run.log" } }],
  });
});

test("Given the diff of a text file in Japanese, when the page shows it, then it shows the diff's lines with no toggle of translation, and none goes to be translated", async () => {
  setLanguage("en");
  open();
  markChanged("logs/run.log");
  reply("POST /api/commands, tree", "POST /api/commands, tree");
  page = await mount(() =>
    createComponent(FileView, { path: "logs/run.log", onDiff: true, onClose: () => {} }),
  );
  settleResult(idOf("POST /api/commands, tree"), { base: "abc123", paths: ["logs/run.log"] });
  await after(() => {});
  settleResult(idOf("POST /api/commands, tree"), {
    diff: "diff --git a/logs/run.log b/logs/run.log\n--- a/logs/run.log\n+++ b/logs/run.log\n@@ -1 +1,2 @@\n 一行目と\n+二行目です。\n",
    sides: { old: "一行目と\n", new: "一行目と\n二行目です。\n" },
  });
  await after(() => {});
  const diff = page.querySelector("diffs-container")?.shadowRoot;
  expect([
    [...(diff?.querySelectorAll("[data-content] > [data-line]") ?? [])].map(
      (each) => each.textContent,
    ),
    toggle(),
    asked.map((each) => JSON.parse(each.body ?? "{}").command),
  ]).toEqual([["一行目と", "二行目です。"], null, ["pr", "diff"]]);
});
