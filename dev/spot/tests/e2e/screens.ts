// The main screens of spot's page, on the demo project of kinds.sh: how each is opened, with a
// thread or the comment form beside it.
import type { Locator, Page } from "@playwright/test";
import { PR_DIFF, QUESTION, GOLDEN_PATH, SCREEN_NAMES, type ScreenName } from "./case";
import { expect, send } from "./harness";

const [REMOVED_COMMENT] = PR_DIFF.messages;
const [ASKED] = QUESTION.messages;
const [README_COMMENT] = GOLDEN_PATH.messages;

export type Screen = {
  name: ScreenName;
  open: (page: Page) => Promise<void>;
  /** The text of a rendered file, whose width the layout holds. */
  textOf?: (page: Page) => Locator;
  /** No file is open, so the file pane has no header. */
  hasNoFile?: true;
  /** The comment form's card shows beside the thread's. */
  hasForm?: true;
};

async function choose(page: Page, radio: "Local" | "PR" | "Source" | "Rendered"): Promise<void> {
  await page.getByRole("radio", { name: radio, exact: true }).click();
}

function treeItem(page: Page, name: string): Locator {
  return page.getByRole("tree").getByRole("treeitem", { name: new RegExp(`^${name}`) });
}

export async function openFile(page: Page, path: string): Promise<void> {
  const folders = path.split("/");
  const file = folders.pop() ?? path;
  for (const folder of folders) {
    const item = treeItem(page, folder);
    if ((await item.getAttribute("aria-expanded")) !== "true") await item.click();
  }
  await treeItem(page, file).click();
  // Attached, not visible, as a narrow pane's header leaves the path no width.
  await expect(page.getByRole("heading", { level: 2, name: path, exact: true })).toBeAttached();
}

// The lane keeps one card open, so a thread of another file may show folded.
async function openThread(page: Page, on: string, row: RegExp): Promise<void> {
  const thread = page.getByRole("region", { name: `Thread on ${on}`, exact: true });
  const folded = page.locator("#lane").getByRole("button", { name: row });
  await expect(thread.or(folded).first()).toBeVisible();
  if (!(await thread.isVisible())) await folded.click();
  await expect(thread).toBeVisible();
}

async function openLocal(page: Page, path: string, view: "Source" | "Rendered"): Promise<void> {
  await choose(page, "Local");
  await openFile(page, path);
  await choose(page, view);
}

async function openDiff(page: Page, view: "Source" | "Rendered"): Promise<void> {
  await choose(page, "PR");
  await openFile(page, "README.md");
  await choose(page, view);
}

const README_ROW = /^lines 5-9/;
const readmeThread = (page: Page) => openThread(page, "lines 5-9", README_ROW);
const diffThread = (page: Page) =>
  openThread(page, "line 10 of the old side", /^line 10 of the old side/);
const paragraph = (page: Page) => page.locator("main p").first();

export const SCREENS: readonly Screen[] = [
  {
    name: "no file open",
    hasNoFile: true,
    open: async (page) => {
      await choose(page, "Local");
      // A file is open before this screen, and it takes a moment to show after the switch, so the
      // click waits for its button.
      await page.getByRole("button", { name: "Close file" }).click();
      await openThread(page, "your question", /Can tidy trim every file/);
    },
  },
  {
    name: "README.md rendered",
    open: async (page) => {
      await openLocal(page, "README.md", "Rendered");
      await readmeThread(page);
    },
    textOf: paragraph,
  },
  {
    name: "README.md as source",
    open: async (page) => {
      await openLocal(page, "README.md", "Source");
      await readmeThread(page);
    },
  },
  {
    name: "README.md as source with the comment form",
    hasForm: true,
    open: async (page) => {
      await openLocal(page, "README.md", "Source");
      await page.getByRole("button", { name: "Line 1", exact: true }).click();
      await expect(page.getByRole("textbox", { name: "Comment on line 1" })).toBeVisible();
    },
  },
  {
    name: "README.md's diff, rendered",
    open: async (page) => {
      await openDiff(page, "Rendered");
      await diffThread(page);
    },
    textOf: paragraph,
  },
  {
    name: "README.md's diff as source",
    open: async (page) => {
      await openDiff(page, "Source");
      await diffThread(page);
    },
  },
  {
    name: "docs/slides.html",
    open: async (page) => {
      await openLocal(page, "docs/slides.html", "Rendered");
      await openThread(page, "line 24", /^line 24/);
      await expect(page.frameLocator("iframe").locator("h1")).toBeVisible();
    },
    textOf: (page) => page.locator("iframe"),
  },
  {
    name: "docs/options.json",
    open: async (page) => {
      await openLocal(page, "docs/options.json", "Rendered");
      await openThread(page, "line 4", /^line 4/);
    },
    textOf: (page) => page.getByRole("heading", { name: "trims" }),
  },
  {
    name: "docs/design.md translated",
    open: async (page) => {
      await openLocal(page, "docs/design.md", "Rendered");
      await openThread(page, "line 3", /^line 3/);
      const translate = page.getByRole("button", { name: "Translate", exact: true });
      if ((await translate.getAttribute("aria-pressed")) !== "true") await translate.click();
      await expect(page.getByRole("heading", { name: "Design notes for tidy" })).toBeVisible();
    },
    textOf: paragraph,
  },
];

if (SCREENS.map((screen) => screen.name).join() !== SCREEN_NAMES.join()) {
  throw new Error("screens.ts must give each screen that the layout case names, in its order");
}

async function commentOnLine(page: Page, path: string, line: number, comment: string) {
  await openLocal(page, path, "Source");
  await page.getByRole("button", { name: `Line ${line}`, exact: true }).click();
  await send(page.getByRole("textbox", { name: `Comment on line ${line}` }), comment);
  await expectStanding(page, `line ${line}`, "Doing");
}

async function expectStanding(page: Page, on: string, stand: "Doing" | "Done"): Promise<void> {
  const thread = page.getByRole("region", { name: new RegExp(`^Thread on ${on}`) });
  await expect(thread.getByText(stand, { exact: true })).toBeVisible();
}

// The comments that a record holds show what Claude Code wrote, once Done; each other stays Doing.
export async function openThreads(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Ask Claude Code" }).click();
  const question = page.getByRole("textbox", { name: "Ask Claude Code" });
  await question.fill(ASKED.params.comment);
  await expect(page.getByText("to send")).toBeVisible();
  await question.press("Enter");
  await expectStanding(page, "your question", "Done");

  await openLocal(page, "README.md", "Source");
  await page.getByRole("button", { name: "Line 5", exact: true }).click();
  await page.getByRole("button", { name: "Line 9", exact: true }).click({ modifiers: ["Shift"] });
  await send(
    page.getByRole("textbox", { name: "Comment on lines 5-9" }),
    README_COMMENT.params.comment,
  );
  await expectStanding(page, "lines 5-9", "Done");

  await commentOnLine(page, "docs/slides.html", 24, "Say what tidy is.");
  await commentOnLine(page, "docs/options.json", 4, "Say which lines these are.");
  await commentOnLine(page, "docs/design.md", 3, "Why read it all at once?");

  await openDiff(page, "Source");
  await page
    .locator('[data-gutter] > [data-column-number="10"][data-line-type="change-deletion"]')
    .click();
  await send(
    page.getByRole("textbox", { name: "Comment on line 10 of the old side" }),
    REMOVED_COMMENT.params.comment,
  );
  await expectStanding(page, "line 10 of the old side", "Done");
}
