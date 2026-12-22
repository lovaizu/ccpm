// A file's prose in the page's language, in its lines, as the page shows the lines of a file of any
// kind.
import { asked, bodiesAsked, commandIdAt, reply, replyTimes } from "../../browser";
import { afterEach, expect, test } from "bun:test";
import { settle as settleResult } from "../../../../../src/state/commands";
import { after, choose } from "../../mount";
import { changeFile, showFile } from "./shownFile";

let page: HTMLElement | undefined;

afterEach(() => localStorage.clear());

// The page asks for the file's lines first, then for the translation of each run in turn.
const FIRST_RUN = 1;
const SECOND_RUN = 2;

// Each case's file holds runs of its own, named by `tag`, as the page asks for a run once: two
// runs, a blank line between them, as written and as translated.
const linesOf = (tag: string) => [`// 一行目です。${tag}`, "run();", "", `// 次です。${tag}`];
const translatedOf = (tag: string) => [
  `// It's line one. ${tag}`,
  "run();",
  "",
  `// It's next. ${tag}`,
];
const numbered = (lines: string[]) => lines.map((line, index) => `${index + 1}${line}`);

async function show(path: string, lines: string[], runs = 0): Promise<void> {
  page = await showFile(path, lines, runs);
}

const translate = () =>
  [...(page?.querySelectorAll<HTMLElement>('[data-slot="toggle"]') ?? [])].find(
    (each) => each.textContent === "Translate",
  ) ?? null;

function turnTranslation(): Promise<void> {
  return after(() => translate()?.click());
}

function shownLines(): (string | null)[] {
  return [...(page?.querySelectorAll("li") ?? [])].map((each) => each.textContent);
}

function answerRuns(tag: string): Promise<void> {
  settleResult(commandIdAt(FIRST_RUN), {
    translations: [
      { lineNumber: 1, prose: `一行目です。${tag}`, translation: `It's line one. ${tag}` },
    ],
  });
  settleResult(commandIdAt(SECOND_RUN), {
    translations: [{ lineNumber: 1, prose: `次です。${tag}`, translation: `It's next. ${tag}` }],
  });
  return after(() => {});
}

// TODO(rn@ccpm): task 004 gives a code and a settings file their Translate, and removes
// test.failing.
test.failing.each(["src/a.ts", "config/app.yaml"])(
  "Given the file %s in Japanese picked, when the page shows it, then its lines show as written with Translate off, and none goes to be translated",
  async (path) => {
    await show(path, linesOf(path));
    expect([shownLines(), translate()?.getAttribute("aria-pressed"), bodiesAsked()]).toEqual([
      numbered(linesOf(path)),
      "false",
      [{ command: "file", params: { path } }],
    ]);
  },
);

// TODO(rn@ccpm): task 004 shows each of these files' lines translated, and removes test.failing.
test.failing.each([
  ["a code file", "src/a.ts", false],
  ["a settings file", "config/app.yaml", false],
  ["a text file", "docs/notes.txt", false],
  ["a Markdown file in its Source view", "docs/a.md", true],
  ["an HTML file in its Source view", "docs/deck.html", true],
])(
  "Given %s in Japanese shown, when the user turns translation on, then each run of its lines goes to be translated as source, and its lines show from the translations, each on its number, the blank line as written",
  async (_, path, toSource) => {
    // An HTML file's rendered view asks the server for the frame's address first.
    if (path.endsWith(".html")) reply("GET /api/html, a deck");
    await show(path, linesOf(path), 2);
    if (toSource) await after(() => choose(page, "Source"));
    asked.length = 0;
    await turnTranslation();
    const sent = bodiesAsked();
    await answerRuns(path);
    expect([sent, shownLines()]).toEqual([
      [`// 一行目です。${path}\nrun();`, `// 次です。${path}`].map((text) => ({
        command: "translate",
        params: { text, language: "en", form: "source" },
      })),
      numbered(translatedOf(path)),
    ]);
  },
);

// TODO(rn@ccpm): task 004 builds what this case reaches, and removes test.failing.
test.failing(
  "Given a code file translated, when the user turns translation off, then its lines show as written again",
  async () => {
    await show("src/off.ts", linesOf("off"), 2);
    await turnTranslation();
    await answerRuns("off");
    await turnTranslation();
    expect([shownLines(), translate()?.getAttribute("aria-pressed")]).toEqual([
      numbered(linesOf("off")),
      "false",
    ]);
  },
);

// TODO(rn@ccpm): task 004 builds what this case reaches, and removes test.failing.
test.failing(
  "Given a code file translated, when the user picks a line of the translation, then the comment form opens on that line, as on the file as written",
  async () => {
    await show("src/pick.ts", linesOf("pick"), 2);
    await turnTranslation();
    await answerRuns("pick");
    await after(() => page?.querySelector<HTMLElement>('button[aria-label="Line 4"]')?.click());
    expect(
      page
        ?.querySelector<HTMLTextAreaElement>('textarea[aria-label^="Comment on"]')
        ?.getAttribute("aria-label"),
    ).toBe("Comment on line 4");
  },
);

// TODO(rn@ccpm): task 004 builds what this case reaches, and removes test.failing.
test.failing(
  "Given a code file translated, when Claude Code changes a line of its second run, then only that run goes to be translated again, and the first run's lines show from the translation they had",
  async () => {
    await show("src/edit.ts", linesOf("edit"), 2);
    await turnTranslation();
    await answerRuns("edit");
    const edited = [...linesOf("edit").slice(0, 3), "// 直しました。edit"];
    asked.length = 0;
    // The file's lines, then the changed run's translation.
    replyTimes("POST /api/commands, tree", 1);
    await changeFile("src/edit.ts", edited);
    const sent = bodiesAsked();
    settleResult(commandIdAt(-1), {
      translations: [
        { lineNumber: 1, prose: "直しました。edit", translation: "It's mended. edit" },
      ],
    });
    await after(() => {});
    expect([sent, shownLines()]).toEqual([
      [
        { command: "file", params: { path: "src/edit.ts" } },
        {
          command: "translate",
          params: { text: "// 直しました。edit", language: "en", form: "source" },
        },
      ],
      numbered([...translatedOf("edit").slice(0, 3), "// It's mended. edit"]),
    ]);
  },
);
