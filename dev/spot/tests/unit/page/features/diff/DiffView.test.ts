import { asked, bodiesAsked, commandIdAt, replyTimes } from "../../browser";
import * as v from "valibot";
import { expect, test } from "bun:test";
import { createRouter, memoryHistory } from "@solidjs/router";
import { createComponent } from "@solidjs/web";
import DiffView from "../../../../../src/features/diff/DiffView";
import { setLanguage } from "../../../../../src/i18n/language";
import { open, settle as settleResult } from "../../../../../src/state/commands";
import { markChanged } from "../../../../../src/state/files";
import { after, mount, settleEach } from "../../mount";

const Command = v.object({
  command: v.string(),
  params: v.object({ text: v.optional(v.string()) }),
});

let page: HTMLElement | undefined;

// On the page's route, as the rendered diff reads the address for its links.
async function show(path: string, results: unknown[], translations = 0): Promise<void> {
  setLanguage("en");
  open();
  replyTimes("POST /api/commands, tree", results.length + translations);
  const Router = createRouter({
    routes: [
      { path: "/", component: () => createComponent(DiffView, { path, onClose: () => {} }) },
    ],
    history: memoryHistory(`/?path=${encodeURIComponent(path)}&mode=pr`),
  });
  page = await mount(() => createComponent(Router, {}));
  await settleEach(results);
}

const showMarkdown = () =>
  show(
    "docs/a.md",
    [
      { base: "abc123", paths: ["docs/a.md"] },
      {
        diff: "@@ -0,0 +1,3 @@\n+# 変えた見出し\n+\n+足した段落です。\n",
        sides: { old: "", new: "# 変えた見出し\n\n足した段落です。\n" },
      },
    ],
    2,
  );

const toggle = () => page?.querySelector<HTMLElement>('[data-slot="toggle"]') ?? null;

function commands(): v.InferOutput<typeof Command>[] {
  return v.parse(v.array(Command), bodiesAsked());
}

function translations(): unknown[] {
  return commands()
    .filter((body) => body.command === "translate")
    .map((body) => body.params.text);
}

// The page asks for the translations of the heading and the paragraph last, in turn, and so that
// none waits into the next case, each is answered.
function answer(): void {
  settleResult(commandIdAt(-2), { text: "Heading" });
  settleResult(commandIdAt(-1), { text: "A paragraph." });
}

async function changed(path: string, results: unknown[]): Promise<string[]> {
  asked.length = 0;
  replyTimes("POST /api/commands, tree", results.length);
  await after(() => markChanged(path));
  await settleEach(results);
  return commands().map((body) => body.command);
}

test.failing(
  "Given the diff of a text file in Japanese, when the page shows it, then it shows the diff's lines with no toggle of translation, and none goes to be translated",
  async () => {
    await show("logs/run.log", [
      { base: "abc123", paths: ["logs/run.log"] },
      {
        diff: "diff --git a/logs/run.log b/logs/run.log\n--- a/logs/run.log\n+++ b/logs/run.log\n@@ -1 +1,2 @@\n 一行目と\n+二行目です。\n",
        sides: { old: "一行目と\n", new: "一行目と\n二行目です。\n" },
      },
    ]);
    const diff = page?.querySelector("diffs-container")?.shadowRoot;
    expect([
      [...(diff?.querySelectorAll("[data-content] > [data-line]") ?? [])].map(
        (each) => each.textContent,
      ),
      toggle(),
      commands().map((body) => body.command),
    ]).toEqual([["一行目と", "二行目です。"], null, ["pr", "diff"]]);
  },
);

test("Given the diff of a Markdown file in Japanese shown rendered, when the user turns translation on, then its heading and its paragraph go to be translated, and none did before", async () => {
  await showMarkdown();
  const before = translations();
  await after(() => toggle()?.click());
  const now = translations();
  answer();
  expect([before, now]).toEqual([[], ["変えた見出し", "足した段落です。"]]);
});

test("Given the diff of a Markdown file shown, when the server tells a change to the file, then the page asks for the pull request and the file's diff again, and shows the new diff", async () => {
  await showMarkdown();
  const asking = await changed("docs/a.md", [
    { base: "abc123", paths: ["docs/a.md"] },
    {
      diff: "@@ -0,0 +1,3 @@\n+# 新しい見出し\n+\n+足した段落です。\n",
      sides: { old: "", new: "# 新しい見出し\n\n足した段落です。\n" },
    },
  ]);
  expect([asking, page?.querySelector("h1")?.textContent]).toEqual([
    ["pr", "diff"],
    "新しい見出し",
  ]);
});

test("Given the diff of a Markdown file shown, when the server tells a change to another file, then the page asks for the pull request alone, and the diff stays", async () => {
  await showMarkdown();
  const asking = await changed("docs/b.md", [
    { base: "abc123", paths: ["docs/a.md", "docs/b.md"] },
  ]);
  expect([asking, page?.querySelector("h1")?.textContent]).toEqual([["pr"], "変えた見出し"]);
});

test("Given the diff of an HTML file, whose kind gives a rendered view of the file alone, when the page shows it, then it shows the diff's lines, with no switch of the view and no toggle", async () => {
  await show("docs/deck.html", [
    { base: "abc123", paths: ["docs/deck.html"] },
    {
      diff: "diff --git a/docs/deck.html b/docs/deck.html\n--- a/docs/deck.html\n+++ b/docs/deck.html\n@@ -1 +1,2 @@\n <h1>Deck</h1>\n+<p>A slide.</p>\n",
      sides: { old: "<h1>Deck</h1>\n", new: "<h1>Deck</h1>\n<p>A slide.</p>\n" },
    },
  ]);
  const diff = page?.querySelector("diffs-container")?.shadowRoot;
  expect([
    [...(diff?.querySelectorAll("[data-content] > [data-line]") ?? [])].map(
      (each) => each.textContent,
    ),
    page?.querySelector('[role="radio"]') ?? null,
    toggle(),
    commands().map((body) => body.command),
  ]).toEqual([["<h1>Deck</h1>", "<p>A slide.</p>"], null, null, ["pr", "diff"]]);
});
