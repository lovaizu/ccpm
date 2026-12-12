import { asked, commandIdAt, replyTimes, settle } from "../../browser";
import { expect, test } from "bun:test";
import { createRouter, memoryHistory } from "@solidjs/router";
import { createComponent } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import FileView from "../../../../../src/features/file/FileView";
import { setLanguage } from "../../../../../src/i18n/language";
import { open, settle as settleResult } from "../../../../../src/state/commands";
import { markChanged } from "../../../../../src/state/files";
import { choose, mount } from "./mount";

let page: HTMLElement | undefined;

async function after(act: () => void): Promise<void> {
  act();
  flush();
  await settle();
  flush();
}

// The page asks for the translations of the heading and the paragraph last, in turn.
const FIRST = -2;
const SECOND = -1;

// The diff's blocks differ from the file's, as the page asks for each block's translation once
// while the test's file runs.
const TEXT = "# 見出し\n\n段落です。\n";
const CHANGED = "# 変えた見出し\n\n足した段落です。\n";

// The page mounts under a router, as the rendered file reads the address for its links.
async function show(
  onDiff: boolean,
  results: unknown[],
  translations: number,
): Promise<(onDiff: boolean) => void> {
  setLanguage("en");
  open();
  replyTimes("POST /api/commands, tree", results.length + translations);
  const [diffShown, setDiffShown] = createSignal(onDiff);
  const Router = createRouter({
    routes: [
      {
        path: "/",
        component: () =>
          createComponent(FileView, {
            path: "docs/a.md",
            get onDiff() {
              return diffShown();
            },
            onClose: () => {},
          }),
      },
    ],
    history: memoryHistory("/"),
  });
  page = await mount(() => createComponent(Router, {}));
  await settleEach(results);
  return setDiffShown;
}

async function settleEach(results: unknown[]): Promise<void> {
  for (const result of results) {
    settleResult(commandIdAt(-1), result);
    await after(() => {});
  }
}

async function switchTo(
  toDiff: (onDiff: boolean) => void,
  onDiff: boolean,
  results: unknown[],
): Promise<void> {
  replyTimes("POST /api/commands, tree", results.length);
  await after(() => toDiff(onDiff));
  await settleEach(results);
}

const showFile = () => show(false, [{ lines: TEXT.split("\n").slice(0, -1) }], 2);
const showDiff = () =>
  show(
    true,
    [
      { base: "abc123", paths: ["docs/a.md"] },
      {
        diff: "@@ -0,0 +1,3 @@\n+# 変えた見出し\n+\n+足した段落です。\n",
        sides: { old: "", new: CHANGED },
      },
    ],
    2,
  );

const toggle = () => page?.querySelector<HTMLElement>('[data-slot="toggle"]') ?? null;

function translations(): unknown[] {
  return asked
    .map((each) => JSON.parse(each.body ?? "{}"))
    .filter((body) => body.command === "translate")
    .map((body) => body.params.text);
}

// So that no translation waits into the next case.
function answer(): void {
  settleResult(commandIdAt(FIRST), { text: "Heading" });
  settleResult(commandIdAt(SECOND), { text: "A paragraph." });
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

test("Given the diff of a Markdown file in Japanese shown rendered, when the user turns translation on, then its heading and its paragraph go to be translated, and none did before", async () => {
  await showDiff();
  const before = translations();
  await after(() => toggle()?.click());
  const now = translations();
  answer();
  expect([before, now]).toEqual([[], ["変えた見出し", "足した段落です。"]]);
});

test.each([
  ["a Markdown file", showFile],
  ["the diff of a Markdown file", showDiff],
])(
  "Given %s shown rendered, when the user switches it to Source, then it shows no toggle of translation",
  async (_, showIt) => {
    await showIt();
    const before = toggle()?.textContent;
    await after(() => choose(page, "Source"));
    expect([before, toggle()]).toEqual(["Translate", null]);
  },
);

test("Given a Markdown file translated, when the user switches to its diff, then the diff shows rendered as written with translation off, and none of it goes to be translated", async () => {
  const toDiff = await show(false, [{ lines: ["# 表題", "", "本文です。"] }], 2);
  await after(() => toggle()?.click());
  answer();
  asked.length = 0;
  await switchTo(toDiff, true, [
    { base: "abc123", paths: ["docs/a.md"] },
    {
      diff: "@@ -0,0 +1,3 @@\n+# 差分の表題\n+\n+差分の本文です。\n",
      sides: { old: "", new: "# 差分の表題\n\n差分の本文です。\n" },
    },
  ]);
  expect([
    page?.querySelector("h1")?.textContent,
    [toggle()?.textContent, toggle()?.getAttribute("aria-pressed")],
    translations(),
  ]).toEqual(["差分の表題", ["Translate", "false"], []]);
});

test("Given the diff of a Markdown file translated, when the user switches to the file, then the file shows rendered as written with translation off, and none of it goes to be translated", async () => {
  const toDiff = await show(
    true,
    [
      { base: "abc123", paths: ["docs/a.md"] },
      {
        diff: "@@ -0,0 +1,3 @@\n+# 変更の表題\n+\n+変更の本文です。\n",
        sides: { old: "", new: "# 変更の表題\n\n変更の本文です。\n" },
      },
    ],
    2,
  );
  await after(() => toggle()?.click());
  answer();
  asked.length = 0;
  await switchTo(toDiff, false, [{ lines: ["# ファイルの表題", "", "ファイルの本文です。"] }]);
  expect([
    page?.querySelector("h1")?.textContent,
    [toggle()?.textContent, toggle()?.getAttribute("aria-pressed")],
    translations(),
  ]).toEqual(["ファイルの表題", ["Translate", "false"], []]);
});

// Each result comes once the command before it has, as the diff waits for the pull request's base.
async function changed(path: string, results: unknown[]): Promise<unknown[]> {
  asked.length = 0;
  replyTimes("POST /api/commands, tree", results.length);
  await after(() => markChanged(path));
  await settleEach(results);
  return asked.map((each) => JSON.parse(each.body ?? "{}").command);
}

test("Given the diff of a Markdown file shown, when the server tells a change to the file, then the page asks for the pull request and the file's diff again, and shows the new diff", async () => {
  await showDiff();
  const commands = await changed("docs/a.md", [
    { base: "abc123", paths: ["docs/a.md"] },
    {
      diff: "@@ -0,0 +1,3 @@\n+# 新しい見出し\n+\n+足した段落です。\n",
      sides: { old: "", new: "# 新しい見出し\n\n足した段落です。\n" },
    },
  ]);
  expect([commands, page?.querySelector("h1")?.textContent]).toEqual([
    ["pr", "diff"],
    "新しい見出し",
  ]);
});

test("Given the diff of a Markdown file shown, when the server tells a change to another file, then the page asks for the pull request alone, and the diff stays", async () => {
  await showDiff();
  const commands = await changed("docs/b.md", [
    { base: "abc123", paths: ["docs/a.md", "docs/b.md"] },
  ]);
  expect([commands, page?.querySelector("h1")?.textContent]).toEqual([["pr"], "変えた見出し"]);
});
