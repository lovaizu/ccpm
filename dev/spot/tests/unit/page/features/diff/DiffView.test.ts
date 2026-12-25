import { asked, bodiesAsked, replyTimes } from "../../browser";
import * as v from "valibot";
import { afterEach, expect, test } from "bun:test";
import { createRouter, memoryHistory } from "@solidjs/router";
import { createComponent } from "@solidjs/web";
import DiffView from "../../../../../src/features/diff/DiffView";
import { setLanguage } from "../../../../../src/i18n/language";
import { open } from "../../../../../src/state/commands";
import { markChanged } from "../../../../../src/state/files";
import { keptView } from "../../../../../src/state/view";
import { after, choose, mount, settleEach } from "../../mount";
import {
  answerPassage,
  answerPieces,
  partComes,
  pieceOf,
  replyToTranslation,
} from "../../translating";

const Command = v.object({
  command: v.string(),
  params: v.object({
    blocks: v.optional(v.array(v.object({ text: v.string() })), []),
  }),
});

let page: HTMLElement | undefined;

// On the page's route, as the rendered diff reads the address for its links.
async function show(path: string, results: unknown[], translations = 0): Promise<void> {
  setLanguage("en");
  open();
  replyTimes("POST /api/commands, tree", results.length);
  replyToTranslation(translations);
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
    1,
  );

const toggle = () => page?.querySelector<HTMLElement>('[data-slot="toggle"]') ?? null;

const isUnderWay = () => page?.querySelector('[data-slot="toggle"] [role="progressbar"]') !== null;

function commands(): v.InferOutput<typeof Command>[] {
  return v.parse(v.array(Command), bodiesAsked());
}

function translations(): unknown[] {
  return commands()
    .filter((body) => body.command === "passage")
    .flatMap(({ params }) => params.blocks.map(({ text }) => text));
}

async function changed(path: string, results: unknown[]): Promise<string[]> {
  asked.length = 0;
  replyTimes("POST /api/commands, tree", results.length);
  await after(() => markChanged(path));
  await settleEach(results);
  return commands().map((body) => body.command);
}

test("Given the diff of a Markdown file in Japanese shown rendered, when the user turns translation on, then its heading and its paragraph go to be translated, and none did before", async () => {
  await showMarkdown();
  const before = translations();
  await after(() => toggle()?.click());
  const now = translations();
  // So that the passage waits into no other case.
  await answerPassage(0, []);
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

test("Given the diff of an HTML file, whose kind gives a rendered view of the file alone, when the page shows it, then it shows the diff's lines, with no switch of the view", async () => {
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
    commands().map((body) => body.command),
  ]).toEqual([["<h1>Deck</h1>", "<p>A slide.</p>"], null, ["pr", "diff"]]);
});

const shownRows = () => [
  ...(page
    ?.querySelector("diffs-container")
    ?.shadowRoot?.querySelectorAll<HTMLElement>("[data-content] > [data-line]") ?? []),
];

const rows = () => shownRows().map((each) => each.textContent);

function clickRow(text: string): void {
  shownRows()
    .find((each) => each.textContent === text)
    ?.click();
}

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

// The page asks for the new side's run, then the old side's.
async function answerSides(path: string): Promise<void> {
  await answerPieces(0, [2, `新しい行 ${path}`, `A new line ${path}`]);
  await answerPieces(1, [2, `古い行 ${path}`, `An old line ${path}`]);
}

const translatedRows = (path: string) => [
  "{",
  `  "note": "An old line ${path}"`,
  `  "note": "A new line ${path}"`,
  "}",
];

const PATHS = ["src/a.ts", "config/app.yaml", "config/a.json", "logs/run.log", "docs/deck.html"];

test.each(PATHS)(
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

test.each(PATHS)(
  "Given the diff of %s in Japanese, when the user turns translation on, then each side's file goes to be translated by its runs as source, and each line of the diff shows from its side's translation",
  async (path) => {
    await show(path, [{ base: "abc123", paths: [path] }, diffOfNote(path)], 2);
    await after(() => toggle()?.click());
    await answerSides(path);
    const sent = translations();
    expect([sent, rows()]).toEqual([[newNote(path), oldNote(path)], translatedRows(path)]);
  },
);

test("Given a JSON file's diff, when a translation of its new side translates a key, then that line shows as written, and its run is asked for again", async () => {
  const path = "config/key.json";
  await show(path, [{ base: "abc123", paths: [path] }, diffOfNote(path)], 3);
  await after(() => toggle()?.click());
  await answerPieces(0, [2, "note", "メモ"]);
  const read = [rows(), translations().filter((text) => text === newNote(path)).length];
  // So that the file waits into no other case.
  await answerPassage(1, []);
  await answerPassage(2, []);
  expect(read).toEqual([
    ["{", `  "note": "古い行 ${path}"`, `  "note": "新しい行 ${path}"`, "}"],
    2,
  ]);
});

test("Given a code file's diff whose translation is on its way, when the model has written one line's, then that line shows from it, and the others as written", async () => {
  const place = "midway";
  await show("src/a.ts", [{ base: "abc123", paths: ["src/a.ts"] }, diffOfLines(place)], 2);
  await after(() => toggle()?.click());
  await partComes(0, pieceOf([2, "新しい二行目", "A new line two"]));
  const read = [rows(), isUnderWay()];
  // So that the file waits into no other case.
  await answerPassage(0, []);
  await answerPassage(1, []);
  expect(read).toEqual([
    [
      `one(); // 一行目 ${place}`,
      "two(); // 古い二行目",
      "three(); // 古い三行目",
      "two(); // A new line two",
      "run();",
    ],
    true,
  ]);
});

test("Given the diff of a Markdown file in its Source view, when the user turns translation on, then Translate shows that it's under way until the translation comes, and each line of the diff shows from its side's translation", async () => {
  const path = "docs/a.md";
  await show(path, [{ base: "abc123", paths: [path] }, diffOfNote(path)], 2);
  await after(() => choose(page, "Source"));
  await after(() => toggle()?.click());
  const before = isUnderWay();
  await answerSides(path);
  expect([before, isUnderWay(), rows()]).toEqual([true, false, translatedRows(path)]);
});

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
// from a selection of text, so a press selects no text here, as in a browser, unless a case gives
// the range that Chromium gives in its state.
let composedRanges: StaticRangeInit[] = [];
afterEach(() => {
  composedRanges = [];
});
Object.defineProperty(Selection.prototype, "getComposedRanges", {
  value: () => composedRanges.map((range) => ({ ...range, collapsed: false })),
  configurable: true,
});

const commentForm = () =>
  page
    ?.querySelector<HTMLTextAreaElement>('textarea[aria-label^="Comment on"]')
    ?.getAttribute("aria-label");

// A diff whose removed lines and added line lie at other numbers on their sides, each side one run
// of its own, named by `tag`, as the page asks for a run once.
function diffOfLines(tag: string): { diff: string; sides: { old: string; new: string } } {
  const path = "src/a.ts";
  return {
    diff: `diff --git a/${path} b/${path}\n--- a/${path}\n+++ b/${path}\n@@ -1,4 +1,3 @@\n one(); // 一行目 ${tag}\n-two(); // 古い二行目\n-three(); // 古い三行目\n+two(); // 新しい二行目\n run();\n`,
    sides: {
      old: `one(); // 一行目 ${tag}\ntwo(); // 古い二行目\nthree(); // 古い三行目\nrun();\n`,
      new: `one(); // 一行目 ${tag}\ntwo(); // 新しい二行目\nrun();\n`,
    },
  };
}

test.each([
  ["a removed line", "three(); // An old line three", "Comment on line 3 of the old side"],
  ["an added line", "two(); // A new line two", "Comment on line 2 of the new side"],
])(
  "Given a code file's diff translated, when the user picks %s of the translation, then the comment form opens on its line in its side's file, as on the diff as written",
  async (_, line, place) => {
    await show("src/a.ts", [{ base: "abc123", paths: ["src/a.ts"] }, diffOfLines(place)], 2);
    await after(() => toggle()?.click());
    await answerPieces(
      0,
      [1, `一行目 ${place}`, "Line one"],
      [2, "新しい二行目", "A new line two"],
    );
    await answerPieces(
      1,
      [1, `一行目 ${place}`, "Line one"],
      [2, "古い二行目", "An old line two"],
      [3, "古い三行目", "An old line three"],
    );
    await after(() => clickRow(line));
    expect(commentForm()).toBe(place);
  },
);

// Chromium gives the caret in a field as a range around the field, which a press on a line's number
// leaves in place, as a number takes no selection.
test("Given the caret in a field beside the diff, when the user presses an added line's number, then the comment form opens on that line", async () => {
  await show("src/a.ts", [{ base: "abc123", paths: ["src/a.ts"] }, diffOfLines("caret")]);
  const lane = document.createElement("div");
  lane.append(document.createElement("textarea"));
  composedRanges = [{ startContainer: lane, startOffset: 0, endContainer: lane, endOffset: 1 }];
  const number = page
    ?.querySelector("diffs-container")
    ?.shadowRoot?.querySelector<HTMLElement>(
      '[data-gutter] > [data-column-number="2"][data-line-type="change-addition"]',
    );
  await after(() => number?.click());
  expect(commentForm()).toBe("Comment on line 2 of the new side");
});

const PATCH = "--- a/src/a.ts\n+++ b/src/a.ts\n@@ -2,2 +2,2 @@\n two\n-three\n+3\n";
const SIDES = { old: "one\ntwo\nthree\nfour\n", new: "one\ntwo\n3\nfour\n" };

test.each([
  {
    given: "an added line of a diff that gives its sides",
    sides: SIDES,
    line: "3",
    range: { start: 3, end: 3, side: "new", seen: "1\tone\n2\ttwo\n3\t3\n4\tfour" },
    then: "the new side's lines around it",
  },
  {
    given: "an added line of a diff that gives no sides",
    sides: null,
    line: "3",
    range: { start: 3, end: 3, side: "new", seen: "2\ttwo\n3\t3" },
    then: "the new side's lines around it that the diff holds",
  },
  {
    given: "a removed line",
    sides: SIDES,
    line: "three",
    range: { start: 3, end: 3, side: "old" },
    then: "no lines around it, as no fix moves the old side's",
  },
])(
  "Given $given, when the user picks it, then the comment form opens with $then",
  async ({ sides, line, range }) => {
    await show("src/a.ts", [
      { base: "abc123", paths: ["src/a.ts"] },
      { diff: PATCH, sides },
    ]);
    await after(() => clickRow(line));
    expect(keptView().open).toEqual({ kind: "form", range });
  },
);
