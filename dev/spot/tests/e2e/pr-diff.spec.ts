// PR mode's golden path, on spot's real server and page in Chromium, with the double of the mod
// replaying Claude Code's recorded replies and the double of GitHub CLI naming the pull request's
// base branch: the user switches to PR, opens README.md's diff, rendered with the blocks that it
// removes and adds marked, and comments on a line of a removed code block and on an added
// paragraph, each thread beside its block, and the fix that the second comment asks shows in the
// rendered diff as an added block.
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

// The rendered element of the line `start` on its side, `old` for a removed block and `new` for an
// added one: the frame that carries its line, inside the run of removed blocks, `<del>`, or the
// added block, `<ins>`, that holds it.
function elementOf(page: Page, { start, side }: { start: number; side: "old" | "new" }): Locator {
  const block = side === "old" ? '[data-side="old"]' : "ins";
  return page.locator(`${block} [data-line="${start}"]`);
}

// The number of the element `element` of the line `start`, which the user clicks to pick it.
function numberOf(element: Locator, { start }: { start: number }): Locator {
  return element.getByRole("button", { name: `Line ${start}`, exact: true });
}

// How far, in pixels, the top of the thread's row, `row`, which tops its card, lies from the top of
// the element, `line`, once both show.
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
  const removed = elementOf(page, REMOVED);
  const added = elementOf(page, ADDED);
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
  await spot.did("press the removed line 10", () => numberOf(removed, REMOVED).click());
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

  await spot.did("press the added line 7", () => numberOf(added, ADDED).click());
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
    // The fixed line, in an added block of the rendered diff.
    await expect(page.locator("ins", { hasText: line })).toHaveCount(1);
    const load = await loadOf(page);
    expect(load).toBe("first");
    return { line, load };
  });
});
