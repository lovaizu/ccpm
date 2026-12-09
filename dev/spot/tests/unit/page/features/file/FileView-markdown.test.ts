// How the page shows a Markdown file picked, and in PR mode its diff: rendered as written, until
// the user turns translation on, which the rendered view alone offers.
import { asked, idOf, reply, replyWithId, settle } from "../../browser";
import { expect, test } from "bun:test";
import { createRouter, memoryHistory } from "@solidjs/router";
import { createComponent } from "@solidjs/web";
import { flush } from "solid-js";
import FileView from "../../../../../src/features/file/FileView";
import { setLanguage } from "../../../../../src/i18n/language";
import { open, settle as settleResult } from "../../../../../src/state/commands";
import { markChanged } from "../../../../../src/state/files";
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

// The ids that the server gives the commands of the first and the second translation.
const FIRST = "00000000-0000-4000-8000-000000000001";
const SECOND = "00000000-0000-4000-8000-000000000002";

// The file's text: a heading and a paragraph in Japanese, each other in the diff than in the file,
// as the page asks for each block's translation once while the test's file runs.
const TEXT = "# 見出し\n\n段落です。\n";
const CHANGED = "# 変えた見出し\n\n足した段落です。\n";

// Mounts the page in English with docs/a.md picked, on its diff where `onDiff` is true, under a
// router as on the page, as the rendered file reads the address for its links. The commands that
// it asks for give the results `results`, in order, then the ids `ids`.
async function show(onDiff: boolean, results: unknown[], ids: string[]): Promise<void> {
  setLanguage("en");
  open();
  for (const _ of results) reply("POST /api/commands, tree");
  for (const id of ids) replyWithId("POST /api/commands, tree", id);
  const Router = createRouter({
    routes: [
      {
        path: "/",
        component: () =>
          createComponent(FileView, { path: "docs/a.md", onDiff, onClose: () => {} }),
      },
    ],
    history: memoryHistory("/"),
  });
  page = await mount(() => createComponent(Router, {}));
  for (const result of results) {
    settleResult(idOf("POST /api/commands, tree"), result);
    await after(() => {});
  }
}

const showFile = () => show(false, [{ lines: TEXT.split("\n").slice(0, -1) }], [FIRST, SECOND]);
// The page keeps the pull request that it asked for until the server tells a change, so each case
// has it told one, and the page asks for the pull request again.
const showDiff = () => {
  markChanged("docs/a.md");
  return show(
    true,
    [
      { base: "abc123", paths: ["docs/a.md"] },
      {
        diff: "@@ -0,0 +1,3 @@\n+# 変えた見出し\n+\n+足した段落です。\n",
        sides: { old: "", new: CHANGED },
      },
    ],
    [FIRST, SECOND],
  );
};

const toggle = () => page?.querySelector<HTMLElement>('[data-slot="toggle"]') ?? null;

function translations(): unknown[] {
  return asked
    .map((each) => JSON.parse(each.body ?? "{}"))
    .filter((body) => body.command === "translate")
    .map((body) => body.params.text);
}

// The translations asked for come, so that none waits into the next case.
function answer(): void {
  settleResult(FIRST, { text: "Heading" });
  settleResult(SECOND, { text: "A paragraph." });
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

test("Given a Markdown file shown rendered, when the user switches it to Source, then it shows no toggle of translation", async () => {
  await showFile();
  const before = toggle()?.textContent;
  await after(() => choose(page, "Source"));
  expect([before, toggle()]).toEqual(["Translate", null]);
});

test("Given the diff of a Markdown file in Japanese shown rendered, when the user turns translation on, then its heading and its paragraph go to be translated, and none did before", async () => {
  await showDiff();
  const before = translations();
  await after(() => toggle()?.click());
  const now = translations();
  answer();
  expect([before, now]).toEqual([[], ["変えた見出し", "足した段落です。"]]);
});

test("Given the diff of a Markdown file shown rendered, when the user switches it to Source, then it shows no toggle of translation", async () => {
  await showDiff();
  const before = toggle()?.textContent;
  await after(() => choose(page, "Source"));
  expect([before, toggle()]).toEqual(["Translate", null]);
});
