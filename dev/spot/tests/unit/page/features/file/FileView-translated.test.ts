// A file's prose in the page's language, in its lines, as the page shows the lines of a file of any
// kind.
import { asked, bodiesAsked, reply, replyTimes } from "../../browser";
import { afterEach, expect, test } from "bun:test";
import { answerPieces, firstPassage, partComes, passagesAsked, pieceOf } from "../../translating";
import { after, choose, toggleNamed } from "../../mount";
import { changeFile, showFile } from "./shownFile";

let page: HTMLElement | undefined;

afterEach(() => localStorage.clear());

// Two runs of a file named by `tag`, a blank line between them, as written and as translated.
const linesOf = (tag: string) => [`// 一行目です。${tag}`, "run();", "", `// 次です。${tag}`];
const translatedOf = (tag: string) => [
  `// It's line one. ${tag}`,
  "run();",
  "",
  `// It's next. ${tag}`,
];
const numbered = (lines: string[]) => lines.map((line, index) => `${index + 1}${line}`);

async function show(path: string, lines: string[], passages = 0): Promise<void> {
  page = await showFile(path, lines, passages);
}

async function showSource(path: string, toSource: boolean): Promise<void> {
  // An HTML file's rendered view asks the server for the frame's address first.
  if (path.endsWith(".html")) reply("GET /api/html, a deck");
  await show(path, linesOf(path), 1);
  if (toSource) await after(() => choose(page, "Source"));
}

const translate = () => toggleNamed(page, "Translate");

function turnTranslation(): Promise<void> {
  return after(() => translate()?.click());
}

function shownLines(): (string | null)[] {
  return [...(page?.querySelectorAll("li") ?? [])].map((each) => each.textContent);
}

const answerRuns = (tag: string) =>
  answerPieces(
    0,
    [1, `一行目です。${tag}`, `It's line one. ${tag}`],
    [4, `次です。${tag}`, `It's next. ${tag}`],
  );

test.each(["src/a.ts", "config/app.yaml"])(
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

test.each([
  ["a code file", "src/a.ts", false],
  ["a settings file", "config/app.yaml", false],
  ["a text file", "docs/notes.txt", false],
  ["a Markdown file in its Source view", "docs/a.md", true],
  ["an HTML file in its Source view", "docs/deck.html", true],
])(
  "Given %s in Japanese shown, when the user turns translation on, then the runs of its lines go to be translated as source, and its lines show from the translations, each on its number, the blank line as written",
  async (_, path, toSource) => {
    await showSource(path, toSource);
    asked.length = 0;
    await turnTranslation();
    const sent = passagesAsked();
    await answerRuns(path);
    expect([sent, shownLines()]).toEqual([
      [
        firstPassage(path, [
          { id: 1, text: `// 一行目です。${path}\nrun();` },
          { id: 4, text: `// 次です。${path}` },
        ]),
      ],
      numbered(translatedOf(path)),
    ]);
  },
);

test.each([
  ["a code file", "src/coming-one.ts", false],
  ["a Markdown file in its Source view", "docs/coming-one.md", true],
])(
  "Given %s whose translation is on its way, when the model has written one line's, then that line shows from it, the other as written, while Translate shows that it's under way",
  async (_, path, toSource) => {
    await showSource(path, toSource);
    await turnTranslation();
    await partComes(0, pieceOf([1, `一行目です。${path}`, `It's line one. ${path}`]));
    expect([shownLines(), isUnderWay()]).toEqual([
      numbered([...translatedOf(path).slice(0, 3), ...linesOf(path).slice(3)]),
      true,
    ]);
  },
);

test("Given a code file translated, when the user turns translation off, then its lines show as written again", async () => {
  await show("src/off.ts", linesOf("off"), 1);
  await turnTranslation();
  await answerRuns("off");
  await turnTranslation();
  expect([shownLines(), translate()?.getAttribute("aria-pressed")]).toEqual([
    numbered(linesOf("off")),
    "false",
  ]);
});

test("Given a code file translated, when the user picks a line of the translation, then the comment form opens on that line, as on the file as written", async () => {
  await show("src/pick.ts", linesOf("pick"), 1);
  await turnTranslation();
  await answerRuns("pick");
  await after(() => page?.querySelector<HTMLElement>('button[aria-label="Line 4"]')?.click());
  expect(
    page
      ?.querySelector<HTMLTextAreaElement>('textarea[aria-label^="Comment on"]')
      ?.getAttribute("aria-label"),
  ).toBe("Comment on line 4");
});

test("Given a code file translated, when Claude Code changes a line of its second run, then only that run goes to be translated again, and the first run's lines show from the translation they had", async () => {
  await show("src/edit.ts", linesOf("edit"), 1);
  await turnTranslation();
  await answerRuns("edit");
  const edited = [...linesOf("edit").slice(0, 3), "// 直しました。edit"];
  asked.length = 0;
  // The file's lines, then the changed run's translation.
  replyTimes("POST /api/commands, tree", 1);
  await changeFile("src/edit.ts", edited);
  const sent = bodiesAsked();
  await answerPieces(-1, [4, "直しました。edit", "It's mended. edit"]);
  expect([sent, shownLines()]).toEqual([
    [
      { command: "file", params: { path: "src/edit.ts" } },
      {
        command: "passage",
        params: {
          language: "en",
          model: "sonnet",
          form: "source",
          blocks: [{ id: 4, text: "// 直しました。edit" }],
          names: [],
          whole: [
            { id: 0, text: "src/edit.ts" },
            { id: 1, text: "// 一行目です。edit\nrun();" },
            { id: 4, text: "// 直しました。edit" },
          ],
        },
      },
    ],
    numbered([...translatedOf("edit").slice(0, 3), "// It's mended. edit"]),
  ]);
});

const modelButton = () =>
  page?.querySelector<HTMLElement>('button[aria-label^="Translation\'s model"]');

const isUnderWay = () => page?.querySelector('[data-slot="toggle"] [role="progressbar"]') !== null;

test.each([
  ["a code file", "src/coming.ts", false],
  ["a JSON file", "config/coming.json", false],
  ["a Markdown file in its Source view", "docs/coming.md", true],
  ["an HTML file in its Source view", "docs/coming.html", true],
])(
  "Given %s in Japanese shown, when the user turns translation on, then Translate, with the button of the model beside it, shows that it's under way until the translation comes",
  async (_, path, toSource) => {
    await showSource(path, toSource);
    const shown = [isUnderWay()];
    await turnTranslation();
    shown.push(isUnderWay());
    await answerRuns(path);
    shown.push(isUnderWay());
    expect([shown, translate()?.nextElementSibling === modelButton()]).toEqual([
      [false, true, false],
      true,
    ]);
  },
);
