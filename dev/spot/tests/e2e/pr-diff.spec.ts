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
import { ADDED, PR_DIFF, PR_RENDERED, REMOVED, type StepName } from "./case";
import { expect, loadOf, openMarked, shownStart, test, type Spot } from "./harness";
import { replyOf } from "./recorded";

const [ON_REMOVED, ON_ADDED] = PR_DIFF.messages;

/** A commented line: its number, and its side, `old` for a removed line and `new` for an added one. */
type Place = { start: number; side: "old" | "new" };

/**
 * A view of the diff: `show`, what the user does to show it once the diff opens; `elementOf`, the
 * element of a commented line, beside which its thread lies; `numberOf`, the number of that
 * element, which the user clicks to pick it; and `addedOf`, the added line or block that shows
 * `line`.
 */
type View = {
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

// A comment that the user writes on a line of README.md's diff: `place`, the line; `sent`, the
// message of the case that sends it; and `steps`, the names of its steps as the case gives them, in
// their order: the press of the line, the comment sent, its prompt, and its answer.
type Comment = {
  place: Place & { path: string };
  sent: (typeof PR_DIFF.messages)[number];
  steps: readonly [StepName, StepName, StepName, StepName];
};

// The user's comment on a line of README.md's diff in `view`: they press the line, write the
// comment, and send it, and its prompt names the line and its answer shows beside the line.
async function commentIn(view: View, page: Page, spot: Spot, comment: Comment): Promise<void> {
  const { place, sent } = comment;
  const [press, write, prompted, answered] = comment.steps;
  // The line as the page names it, in its thread, its row, its field, and its prompt.
  const named = `line ${place.start} of the ${place.side} side`;
  const element = view.elementOf(page, place);
  // The thread's text, and its row, which names its place and tops its card.
  const thread = page.getByRole("region", { name: `Thread on ${named}` });
  const row = page.getByRole("button", { name: new RegExp(`^${named}`) });
  await spot.did(press, () => view.numberOf(element, place).click());
  await spot.did(write, async () => {
    const field = page.getByRole("textbox", { name: `Comment on ${named}` });
    await field.fill(sent.params.comment);
    await field.press("Enter");
  });
  await spot.then(prompted, async () => {
    const prompt = await spot.promptAt(PR_DIFF.messages.indexOf(sent));
    expect(prompt).toMatch(
      new RegExp(`^A comment from spot on ${place.path}, ${named} of the pull request's diff \\(`),
    );
    return prompt;
  });
  await spot.then(answered, async () => {
    const shown = shownStart(replyOf(spot.recording, sent.name).answer);
    await expect(thread).toContainText(shown);
    return { shown, offset: await expectBeside(row, element) };
  });
}

// The case of `view`: the review of README.md's diff in it.
async function reviewIn(view: View, page: Page, spot: Spot): Promise<void> {
  const before = readFileSync(join(spot.project, ADDED.path), "utf-8").split("\n");
  await spot.did("open the page", () => openMarked(page, spot.url));
  await spot.did("switch to PR", () => page.getByRole("radio", { name: "PR" }).click());
  await spot.did("open README.md's diff", () =>
    page.getByRole("treeitem", { name: new RegExp(`^${REMOVED.path}`) }).click(),
  );
  await view.show(spot, page);
  await commentIn(view, page, spot, {
    place: REMOVED,
    sent: ON_REMOVED,
    steps: [
      "press the removed line 10",
      "write the comment on the removed line and send it",
      "the comment's prompt names the removed line of the old side of the diff",
      "the answer shows in the thread beside the removed line",
    ],
  });
  await commentIn(view, page, spot, {
    place: ADDED,
    sent: ON_ADDED,
    steps: [
      "press the added line 7",
      "write the comment on the added line and send it",
      "the comment's prompt names the added line of the new side of the diff",
      "the answer shows in the thread beside the added line",
    ],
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
