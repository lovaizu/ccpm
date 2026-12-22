import { asked, bodiesAsked, commandIdAt, replyTimes } from "../../browser";
import * as v from "valibot";
import { expect, test } from "bun:test";
import { createRouter, memoryHistory } from "@solidjs/router";
import { createComponent } from "@solidjs/web";
import DiffView from "../../../../../src/features/diff/DiffView";
import { setLanguage } from "../../../../../src/i18n/language";
import { open, settle as settleResult } from "../../../../../src/state/commands";
import { markChanged } from "../../../../../src/state/files";
import { after, choose, mount, settleEach } from "../../mount";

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

// TODO(rn@ccpm): task 005 gives the diff of every file a Translate, and replaces this case with the
// one below that shows the diff of a text file with Translate off.
test("Given the diff of a text file in Japanese, when the page shows it, then it shows the diff's lines with no toggle of translation, and none goes to be translated", async () => {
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
});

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

// TODO(rn@ccpm): task 005 gives the diff of an HTML file a Translate, and drops "and no toggle"
// from this case.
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

const rows = () =>
  [
    ...(page
      ?.querySelector("diffs-container")
      ?.shadowRoot?.querySelectorAll("[data-content] > [data-line]") ?? []),
  ].map((each) => each.textContent);

// A diff that both sides' files give whole, each side one run of its own, named by the path, as
// the page asks for a run once.
const oldNote = (path: string) => `{\n  "note": "古い行 ${path}"\n}`;
const newNote = (path: string) => `{\n  "note": "新しい行 ${path}"\n}`;

function diffOfNote(path: string): { diff: string; sides: { old: string; new: string } } {
  return {
    diff: `diff --git a/${path} b/${path}\n--- a/${path}\n+++ b/${path}\n@@ -1,3 +1,3 @@\n {\n-  "note": "古い行 ${path}"\n+  "note": "新しい行 ${path}"\n }\n`,
    sides: { old: `${oldNote(path)}\n`, new: `${newNote(path)}\n` },
  };
}

// The page asks for the old side's run, then the new side's, after the pull request and the diff.
function answerSides(path: string): Promise<void> {
  settleResult(commandIdAt(2), {
    translations: [{ lineNumber: 2, prose: `古い行 ${path}`, translation: `An old line ${path}` }],
  });
  settleResult(commandIdAt(3), {
    translations: [{ lineNumber: 2, prose: `新しい行 ${path}`, translation: `A new line ${path}` }],
  });
  return after(() => {});
}

const translatedRows = (path: string) => [
  "{",
  `  "note": "An old line ${path}"`,
  `  "note": "A new line ${path}"`,
  "}",
];

const PATHS = ["src/a.ts", "config/app.yaml", "config/a.json", "logs/run.log", "docs/deck.html"];

// TODO(rn@ccpm): task 005 gives the diff of each of these files a Translate, and removes
// test.failing.
test.failing.each(PATHS)(
  "Given the diff of %s in Japanese, when the page shows it, then its lines show as written with Translate off, and none goes to be translated",
  async (path) => {
    await show(path, [{ base: "abc123", paths: [path] }, diffOfNote(path)]);
    expect([rows(), toggle()?.getAttribute("aria-pressed"), translations()]).toEqual([
      ["{", `  "note": "古い行 ${path}"`, `  "note": "新しい行 ${path}"`, "}"],
      "false",
      [],
    ]);
  },
);

// TODO(rn@ccpm): task 005 builds what this case reaches, and removes test.failing.
test.failing.each(PATHS)(
  "Given the diff of %s in Japanese, when the user turns translation on, then each side's file goes to be translated by its runs as source, and each line of the diff shows from its side's translation",
  async (path) => {
    await show(path, [{ base: "abc123", paths: [path] }, diffOfNote(path)], 2);
    await after(() => toggle()?.click());
    // After the pull request and the diff.
    const sent = bodiesAsked().slice(2);
    await answerSides(path);
    expect([sent, rows()]).toEqual([
      [oldNote(path), newNote(path)].map((text) => ({
        command: "translate",
        params: { text, language: "en", form: "source" },
      })),
      translatedRows(path),
    ]);
  },
);

// TODO(rn@ccpm): task 005 builds what this case reaches, and removes test.failing.
test.failing(
  "Given the diff of a Markdown file in its Source view, when the user turns translation on, then each line of the diff shows from its side's translation",
  async () => {
    const path = "docs/a.md";
    await show(path, [{ base: "abc123", paths: [path] }, diffOfNote(path)], 2);
    await after(() => choose(page, "Source"));
    await after(() => toggle()?.click());
    await answerSides(path);
    expect(rows()).toEqual(translatedRows(path));
  },
);

test("Given the diff of a code file that gives no sides and holds neither whole, as one too large, when the page shows it, then it offers no Translate, as no run of a side's file holds its lines", async () => {
  await show("src/a.ts", [
    { base: "abc123", paths: ["src/a.ts"] },
    {
      diff: "diff --git a/src/a.ts b/src/a.ts\n--- a/src/a.ts\n+++ b/src/a.ts\n@@ -1 +1 @@\n-// 古い\n+// 新しい\n",
      sides: null,
    },
  ]);
  expect([rows(), toggle()]).toEqual([["// 古い", "// 新しい"], null]);
});

// happy-dom's Selection has no getComposedRanges(), which a pick reads to tell a press on a line
// from a selection of text, so a press selects no text here, as in a browser.
Object.defineProperty(Selection.prototype, "getComposedRanges", {
  value: () => [],
  configurable: true,
});

// A diff whose removed lines and added line lie at other numbers on their sides, each side one run
// of its own, named by `tag`, as the page asks for a run once.
function diffOfLines(tag: string): { diff: string; sides: { old: string; new: string } } {
  const path = "src/a.ts";
  return {
    diff: `diff --git a/${path} b/${path}\n--- a/${path}\n+++ b/${path}\n@@ -1,4 +1,3 @@\n // 一行目 ${tag}\n-// 古い二行目\n-// 古い三行目\n+// 新しい二行目\n run();\n`,
    sides: {
      old: `// 一行目 ${tag}\n// 古い二行目\n// 古い三行目\nrun();\n`,
      new: `// 一行目 ${tag}\n// 新しい二行目\nrun();\n`,
    },
  };
}

// TODO(rn@ccpm): task 005 builds what this case reaches, and removes test.failing.
test.failing.each([
  ["a removed line", "// An old line three", "Comment on line 3 of the old side"],
  ["an added line", "// A new line two", "Comment on line 2 of the new side"],
])(
  "Given a code file's diff translated, when the user picks %s of the translation, then the comment form opens on its line in its side's file, as on the diff as written",
  async (_, line, place) => {
    await show("src/a.ts", [{ base: "abc123", paths: ["src/a.ts"] }, diffOfLines(place)], 2);
    await after(() => toggle()?.click());
    settleResult(commandIdAt(2), {
      lines: [`// Line one ${place}`, "// An old line two", "// An old line three", "run();"],
    });
    settleResult(commandIdAt(3), {
      lines: [`// Line one ${place}`, "// A new line two", "run();"],
    });
    await after(() => {});
    const row = [
      ...(page
        ?.querySelector("diffs-container")
        ?.shadowRoot?.querySelectorAll<HTMLElement>("[data-content] > [data-line]") ?? []),
    ].find((each) => each.textContent === line);
    await after(() => row?.click());
    expect(
      page
        ?.querySelector<HTMLTextAreaElement>('textarea[aria-label^="Comment on"]')
        ?.getAttribute("aria-label"),
    ).toBe(place);
  },
);
