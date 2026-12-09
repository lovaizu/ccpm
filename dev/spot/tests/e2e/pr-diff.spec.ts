// PR mode's golden path, on spot's real server and page in Chromium, with the double of the mod
// replaying Claude Code's recorded replies and the double of GitHub CLI naming the pull request's
// base branch, in each view of README.md's diff: the user switches to PR, opens README.md's diff,
// as its source, the unified diff that @pierre/diffs draws, or rendered, with the blocks that it
// removes and adds marked, and comments on the removed line 10 and on the added line 7, each thread
// beside its line, or the block that holds it, and the fix that the second comment asks shows in
// the diff.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Locator, Page } from "@playwright/test";
import { ADDED, PR_DIFF, PR_RENDERED, REMOVED } from "./case";
import { expect, loadOf, openMarked, shownStart, test, type Spot } from "./harness";
import { replyOf } from "./recorded";

const [ON_REMOVED, ON_ADDED] = PR_DIFF.messages;
// Each commented line as the page names it, in its thread, its row, its field, and its prompt.
const ON_OLD = `line ${REMOVED.start} of the old side`;
const ON_NEW = `line ${ADDED.start} of the new side`;

/** A commented line: its number, and its side, `old` for a removed line and `new` for an added one. */
type Place = { start: number; side: "old" | "new" };

/**
 * A view of the diff: the case played in it; `show`, what the user does to show it once the diff
 * opens; `elementOf`, the element of a commented line, beside which its thread lies; `numberOf`,
 * the number of that element, which the user clicks to pick it; and `addedOf`, the added line or
 * block that shows `line`.
 */
type View = {
  played: typeof PR_DIFF | typeof PR_RENDERED;
  show: (spot: Spot, page: Page) => Promise<void>;
  elementOf: (page: Page, place: Place) => Locator;
  numberOf: (element: Locator, place: Place) => Locator;
  addedOf: (page: Page, line: string) => Locator;
};

// The unified diff, as @pierre/diffs draws it in its shadow tree, which Playwright's selectors reach
// into: each line's element is its number, which the user clicks, as a click on the line's code
// would have Playwright scroll the code sideways to the code's middle first, which a user's click
// doesn't.
const UNIFIED: View = {
  played: PR_DIFF,
  show: (spot, page) =>
    spot.did("show its source", () => page.getByRole("radio", { name: "Source" }).click()),
  elementOf: (page, { start, side }) => {
    const kind = side === "old" ? "change-deletion" : "change-addition";
    return page.locator(
      `[data-gutter] > [data-column-number="${start}"][data-line-type="${kind}"]`,
    );
  },
  numberOf: (element) => element,
  addedOf: (page, line) =>
    page.locator('[data-content] > [data-line-type="change-addition"]', { hasText: line }),
};

// The rendered diff: each line's element is the frame that carries its line, inside the run of
// removed blocks, `<del>`, or the added block, `<ins>`, that holds it, with its number.
const RENDERED: View = {
  played: PR_RENDERED,
  show: async () => {},
  elementOf: (page, { start, side }) => {
    const block = side === "old" ? '[data-side="old"]' : "ins";
    return page.locator(`${block} [data-line="${start}"]`);
  },
  numberOf: (element, { start }) =>
    element.getByRole("button", { name: `Line ${start}`, exact: true }),
  addedOf: (page, line) => page.locator("ins", { hasText: line }),
};

// How far, in pixels, the top of the thread's row, `row`, which tops its card, lies from the top of
// the line's element, `line`, once both show.
async function offsetOf(row: Locator, line: Locator): Promise<number> {
  const [card, number] = [await row.boundingBox(), await line.boundingBox()];
  if (card === null || number === null) throw new Error("the thread or its line isn't shown");
  return card.y - number.y;
}

// A thread lies beside its line where its row's top lies within the height of the line's element
// of its top, as the lane puts the open thread's card at its element's top, and a thread beside
// another element lies an element's height or more away. Gives how far it lies.
async function expectBeside(row: Locator, line: Locator): Promise<number> {
  const height = (await line.boundingBox())?.height ?? 0;
  expect(height).toBeGreaterThan(0);
  await expect.poll(async () => Math.abs(await offsetOf(row, line))).toBeLessThan(height);
  return offsetOf(row, line);
}

// The case of `view`: the review of README.md's diff in it.
async function reviewIn(view: View, page: Page, spot: Spot): Promise<void> {
  const before = readFileSync(join(spot.project, ADDED.path), "utf-8").split("\n");
  const removed = view.elementOf(page, REMOVED);
  const added = view.elementOf(page, ADDED);
  // Each thread's text, and its row, which names its place and tops its card.
  const removedThread = page.getByRole("region", { name: `Thread on ${ON_OLD}` });
  const removedRow = page.getByRole("button", { name: new RegExp(`^${ON_OLD}`) });
  const addedThread = page.getByRole("region", { name: `Thread on ${ON_NEW}` });
  const addedRow = page.getByRole("button", { name: new RegExp(`^${ON_NEW}`) });

  await spot.did("open the page", () => openMarked(page, spot.url));
  await spot.did("switch to PR", () => page.getByRole("radio", { name: "PR" }).click());
  await spot.did("open README.md's diff", () =>
    page.getByRole("treeitem", { name: new RegExp(`^${REMOVED.path}`) }).click(),
  );
  await view.show(spot, page);
  await spot.did("press the removed line 10", () => view.numberOf(removed, REMOVED).click());
  await spot.did("write the comment on the removed line and send it", async () => {
    const field = page.getByRole("textbox", { name: `Comment on ${ON_OLD}` });
    await field.fill(ON_REMOVED.params.comment);
    await field.press("Enter");
  });
  await spot.then(
    "the comment's prompt names the removed line of the old side of the diff",
    async () => {
      const prompt = await spot.promptAt(0);
      expect(prompt).toMatch(
        new RegExp(
          `^A comment from spot on ${REMOVED.path}, ${ON_OLD} of the pull request's diff \\(`,
        ),
      );
      return prompt;
    },
  );
  await spot.then("the answer shows in the thread beside the removed line", async () => {
    const shown = shownStart(replyOf(spot.recording, ON_REMOVED.name).answer);
    await expect(removedThread).toContainText(shown);
    return { shown, offset: await expectBeside(removedRow, removed) };
  });

  await spot.did("press the added line 7", () => view.numberOf(added, ADDED).click());
  await spot.did("write the comment on the added line and send it", async () => {
    const field = page.getByRole("textbox", { name: `Comment on ${ON_NEW}` });
    await field.fill(ON_ADDED.params.comment);
    await field.press("Enter");
  });
  await spot.then(
    "the comment's prompt names the added line of the new side of the diff",
    async () => {
      const prompt = await spot.promptAt(1);
      expect(prompt).toMatch(
        new RegExp(
          `^A comment from spot on ${ADDED.path}, ${ON_NEW} of the pull request's diff \\(`,
        ),
      );
      return prompt;
    },
  );
  await spot.then("the answer shows in the thread beside the added line", async () => {
    const shown = shownStart(replyOf(spot.recording, ON_ADDED.name).answer);
    await expect(addedThread).toContainText(shown);
    return { shown, offset: await expectBeside(addedRow, added) };
  });
  await spot.then("the fix shows in the diff with no reload", async () => {
    const fixed = replyOf(spot.recording, ON_ADDED.name).files[ADDED.path] ?? "";
    const line = fixed.split("\n").find((each) => each !== "" && !before.includes(each)) ?? "";
    expect(line).not.toBe("");
    await expect(view.addedOf(page, line)).toHaveCount(1);
    const load = await loadOf(page);
    expect(load).toBe("first");
    return { line, load };
  });
}

test(PR_DIFF.title, ({ page, spot }) => reviewIn(UNIFIED, page, spot));

test(PR_RENDERED.title, ({ page, spot }) => reviewIn(RENDERED, page, spot));
