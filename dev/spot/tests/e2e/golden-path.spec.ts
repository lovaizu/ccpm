import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Locator } from "@playwright/test";
import { GOLDEN_PATH, PLACE } from "./case";
import {
  addedLineOf,
  exchangeOf,
  expect,
  expectDoing,
  expectDone,
  expectNoReload,
  expectStand,
  expectToItsWorker,
  openReadme,
  send,
  test,
} from "./harness";

const [COMMENT, REPLY] = GOLDEN_PATH.messages;
const LINES = `lines ${PLACE.start}-${PLACE.end}`;

// Headless Chromium hides scrollbars, so the heights show what would bring one, not the width that
// it takes. The page is read at each frame, as the ring reaches past its line at some angles alone.
async function expectNothingToScroll(thread: Locator) {
  const saw = await thread.locator(":scope > ol").evaluate(async (list) => {
    const ring = list.getAnimations({ subtree: true }).find((each) => each.playState === "running");
    const turnMs = Number(ring?.effect?.getComputedTiming().duration);
    const turned = () => Number(ring?.currentTime) / turnMs;
    const start = turned();
    let turns = 0;
    let overflowPx = 0;
    while (ring?.playState === "running" && turns < 1) {
      await new Promise(requestAnimationFrame);
      overflowPx = Math.max(overflowPx, list.scrollHeight - list.clientHeight);
      turns = turned() - start;
    }
    return { turns, overflowPx };
  });
  expect(saw.turns, JSON.stringify(saw)).toBeGreaterThanOrEqual(1);
  expect(saw.overflowPx, JSON.stringify(saw)).toBe(0);
  return saw;
}

async function heightsPxOf(thread: Locator) {
  const heightPx = async (part: Locator) => (await part.boundingBox())?.height;
  return {
    state: await heightPx(exchangeOf(thread, 0).locator(":scope > :last-child")),
    row: await heightPx(thread.getByRole("button", { name: "Resolve" }).locator("..")),
  };
}

// The list's and the card's own heights stay out, as the words that Claude Code adds between change
// them.
async function expectHeightsKept(thread: Locator) {
  await expectStand(exchangeOf(thread, 0), "Doing");
  const doingPx = await heightsPxOf(thread);
  await expectStand(exchangeOf(thread, 0), "Done");
  const donePx = await heightsPxOf(thread);
  expect(donePx).toEqual(doingPx);
  return { doingPx, donePx };
}

async function expectStopHidden(thread: Locator) {
  const stop = thread.getByRole("button", { name: "Stop", exact: true, includeHidden: true });
  await expect(stop).toHaveCount(1);
  await expect(stop).toBeHidden();
  return { stop: "hidden" };
}

test(GOLDEN_PATH.title, async ({ page, spot }) => {
  const before = readFileSync(join(spot.project, PLACE.path), "utf-8").split("\n");
  const thread = page.getByRole("region", { name: `Thread on ${LINES}` });
  const comment = spot.workOf(COMMENT.name);
  const reply = spot.workOf(REPLY.name);

  await openReadme(page, spot);
  await spot.did("show its source", () => page.getByRole("radio", { name: "Source" }).click());
  await spot.did("press line 5", () =>
    page.getByRole("button", { name: `Line ${PLACE.start}`, exact: true }).click(),
  );
  await spot.did("press line 9 with Shift", () =>
    page
      .getByRole("button", { name: `Line ${PLACE.end}`, exact: true })
      .click({ modifiers: ["Shift"] }),
  );
  await spot.did("write the comment and send it", () =>
    send(page.getByRole("textbox", { name: `Comment on ${LINES}` }), COMMENT.params.comment),
  );

  await spot.then("the comment shows Doing, with its worker's first word in its thread", () =>
    expectDoing(exchangeOf(thread, 0), comment),
  );
  await spot.then("the thread gains nothing to scroll while Doing's ring turns", () =>
    expectNothingToScroll(thread),
  );
  await spot.then(
    "the state's line and the row under the reply field keep their heights from Doing to Done",
    () => expectHeightsKept(thread),
  );
  await spot.then("the comment's result shows in its thread, and the comment shows Done", () =>
    expectDone(exchangeOf(thread, 0), comment),
  );
  await spot.then("Stop keeps its place in the row, hidden, once Done", () =>
    expectStopHidden(thread),
  );

  await spot.did("write the reply and send it", () =>
    send(thread.getByRole("textbox", { name: `Reply on ${LINES}` }), REPLY.params.comment),
  );
  await spot.then("the reply goes to the worker of its thread", () =>
    expectToItsWorker(spot, REPLY.name),
  );
  await spot.then(
    "the reply's first word and result show in the thread, and the reply shows Done",
    () => expectDone(exchangeOf(thread, 1), reply),
  );
  await spot.then("the fixed file shows with no reload", async () => {
    const added = addedLineOf(reply, PLACE.path, before);
    await expect(page.getByText(added, { exact: true })).toBeVisible();
    return { added, load: await expectNoReload(page) };
  });

  await spot.did("press Resolve", () => thread.getByRole("button", { name: "Resolve" }).click());
  await spot.then("Resolve takes the thread off the page", async () => {
    await expect(thread).toHaveCount(0);
    // What the server keeps, as a reload shows it.
    await page.reload();
    await expect(page.getByRole("region", { name: /^Thread on / })).toHaveCount(0);
    return { threads: 0 };
  });
});
