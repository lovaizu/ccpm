// The width that the user drags the lane of threads to, on spot's real server and page in Chromium,
// in the state that makes it grow: the file list kept at a width that the window has since scaled.
import type { Page } from "@playwright/test";
import { LANE_WIDTH } from "./case";
import { expect, openReadme, test } from "./harness";

const FILE_LIST_MOVE = 100;
// The file list widens with the window, at the share of the row that its kept width gave it, so
// that its width is no longer the one kept.
const WIDER_WINDOW = 1800;
const LANE_MOVE = 50;
const STEPS = 10;

type Box = { left: number; right: number; width: number };

function boxOf(page: Page, selector: string): Promise<Box> {
  return page.locator(selector).evaluate((element) => {
    const { left, right, width } = element.getBoundingClientRect();
    return { left, right, width };
  });
}

const lane = (page: Page) => boxOf(page, "#lane");
const laneBorder = (page: Page) => boxOf(page, '[role="separator"][aria-label="Resize threads"]');

/** Each width of the lane, in CSS pixels, that the page has the server keep, in order. */
function keptLaneWidths(page: Page): number[] {
  const kept: number[] = [];
  page.on("request", (request) => {
    if (!request.url().endsWith("/api/preferences")) return;
    const lane = (request.postDataJSON() as { lane?: number }).lane;
    if (lane !== undefined) kept.push(lane);
  });
  return kept;
}

/** Waits until the page has laid out what came before and drawn it twice. */
function framesLater(page: Page): Promise<void> {
  return page.evaluate(
    () =>
      new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
  );
}

/** Presses the middle of the border at `box` and moves it `by` pixels, still pressed. */
async function pressAndMove(page: Page, box: Box, by: number): Promise<number> {
  const x = (box.left + box.right) / 2;
  const y = 200;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + by, y, { steps: STEPS });
  await framesLater(page);
  return x + by;
}

test(LANE_WIDTH.title, async ({ page, spot }) => {
  const kept = keptLaneWidths(page);
  let dragged = 0;

  await openReadme(page, spot);
  await spot.did("drag the file list's border right", async () => {
    const border = await boxOf(page, '[role="separator"][aria-label="Resize file list"]');
    const keptFiles = page.waitForRequest((request) => request.url().endsWith("/api/preferences"));
    await pressAndMove(page, border, FILE_LIST_MOVE);
    await page.mouse.up();
    return (await keptFiles).postDataJSON();
  });
  await spot.did("widen the window", async () => {
    const before = await laneBorder(page);
    await page.setViewportSize({ width: WIDER_WINDOW, height: page.viewportSize()?.height ?? 720 });
    await expect.poll(async () => (await laneBorder(page)).left).not.toBe(before.left);
    return { window: WIDER_WINDOW, lane: (await lane(page)).width };
  });
  await spot.did("drag the lane's border left, holding it", async () => {
    const before = await lane(page);
    const pointer = await pressAndMove(page, await laneBorder(page), -LANE_MOVE);
    dragged = before.width + LANE_MOVE;
    return { before: before.width, pointer };
  });

  await spot.then("the lane takes the width that the border shows during the drag", async () => {
    const width = (await lane(page)).width;
    expect(width).toBeCloseTo(dragged, 0);
    return { width, dragged };
  });

  await spot.did("release the lane's border", async () => {
    await page.mouse.up();
    await expect.poll(() => kept.length).toBeGreaterThan(0);
    await framesLater(page);
  });
  await spot.then("the lane keeps that width once the drag ends", async () => {
    const width = (await lane(page)).width;
    const saw = { width, dragged, kept: [...kept] };
    expect(saw.width, JSON.stringify(saw)).toBeCloseTo(dragged, 0);
    expect(
      saw.kept.every((each) => Math.abs(each - dragged) <= 1),
      JSON.stringify(saw),
    ).toBe(true);
    return saw;
  });
});
