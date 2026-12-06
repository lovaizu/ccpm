// PR mode's golden path, on spot's real server and page in Chromium, with the double of the mod
// replaying Claude Code's recorded replies and the double of GitHub CLI naming the pull request's
// base branch: the user switches to PR, opens README.md's diff, as @pierre/diffs draws it, and
// comments on a removed line and on an added line, each thread beside its line, and the fix that
// the second comment asks shows in the diff.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Locator, Page } from "@playwright/test";
import { ADDED, PR_DIFF, REMOVED } from "./case";
import { expect, loadOf, openMarked, shownStart, test } from "./harness";
import { replyOf } from "./recorded";

const [ON_REMOVED, ON_ADDED] = PR_DIFF.messages;
// Each commented line as the page names it, in its thread, its row, its field, and its prompt.
const ON_OLD = `line ${REMOVED.start} of the old side`;
const ON_NEW = `line ${ADDED.start} of the new side`;

// The number of the line `start` of the diff on its side, `old` for a removed line and `new` for an
// added one, which the user clicks to pick the line, as @pierre/diffs draws it in its shadow tree,
// which Playwright's selectors reach into. A click on the line's code would have Playwright scroll
// the code sideways to the code's middle first, which a user's click doesn't.
function numberOf(page: Page, { start, side }: { start: number; side: "old" | "new" }): Locator {
  const kind = side === "old" ? "change-deletion" : "change-addition";
  return page.locator(`[data-gutter] > [data-column-number="${start}"][data-line-type="${kind}"]`);
}

// How far, in pixels, the top of the thread's row, `row`, which tops its card, lies from the top of
// the line's number, `line`, once both show.
async function offsetOf(row: Locator, line: Locator): Promise<number> {
  const [card, number] = [await row.boundingBox(), await line.boundingBox()];
  if (card === null || number === null) throw new Error("the thread or its line isn't shown");
  return card.y - number.y;
}

// A thread lies beside its line where its row's top lies within the line's height of the line's
// top, as the lane puts the open thread's card at its line's top, and a thread beside another line
// lies a line's height or more away. Gives how far it lies.
async function expectBeside(row: Locator, line: Locator): Promise<number> {
  const height = (await line.boundingBox())?.height ?? 0;
  expect(height).toBeGreaterThan(0);
  await expect.poll(async () => Math.abs(await offsetOf(row, line))).toBeLessThan(height);
  return offsetOf(row, line);
}

test(PR_DIFF.title, async ({ page, spot }) => {
  const before = readFileSync(join(spot.project, ADDED.path), "utf-8").split("\n");
  const removed = numberOf(page, REMOVED);
  const added = numberOf(page, ADDED);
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
  await spot.did("press the removed line 10", () => removed.click());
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

  await spot.did("press the added line 7", () => added.click());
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
    // The fixed line, as an added line of the diff.
    await expect(
      page.locator('[data-content] > [data-line-type="change-addition"]', { hasText: line }),
    ).toHaveCount(1);
    const load = await loadOf(page);
    expect(load).toBe("first");
    return { line, load };
  });
});
