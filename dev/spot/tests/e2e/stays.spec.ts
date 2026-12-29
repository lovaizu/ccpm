import type { Locator, Page } from "@playwright/test";
import { FAR_ROW, FAR_ROW_TEXT, GUIDE, LOW_LINE, STAYS, type StepName } from "./case";
import { expect, expectDone, send, test, type Spot } from "./harness";
import { openFile } from "./screens";

const [ON_LOW_LINE, ON_FAR_ROW] = STAYS.messages;
const ROOM_BELOW_PX = 24;

const drawnAt = (page: Page, line: number) => page.locator(`main [data-line="${line}"]`);

async function scrollNearBottom(element: Locator): Promise<number> {
  await element.evaluate((shown, room) => {
    shown.scrollIntoView({ block: "end" });
    let scroller = shown.parentElement;
    while (scroller !== null && scroller.scrollHeight <= scroller.clientHeight) {
      scroller = scroller.parentElement;
    }
    (scroller ?? document.documentElement).scrollBy(0, room);
  }, ROOM_BELOW_PX);
  return topOf(element);
}

function topOf(element: Locator): Promise<number> {
  return element.evaluate((shown) => shown.getBoundingClientRect().top);
}

function watchTopOf(page: Page, line: number): Promise<void> {
  return page.evaluate((watched) => {
    const tops: number[] = [];
    const look = () => {
      const shown = document.querySelector(`main [data-line="${watched}"]`);
      const top = shown?.getBoundingClientRect().top ?? Number.NaN;
      if (!Object.is(tops.at(-1), top)) tops.push(top);
      requestAnimationFrame(look);
    };
    look();
    Object.assign(window, { [`spotE2eTops${watched}`]: tops });
  }, line);
}

function topsOf(page: Page, line: number): Promise<unknown> {
  return page.evaluate(async (watched): Promise<unknown> => {
    await new Promise((drawn) => requestAnimationFrame(() => requestAnimationFrame(drawn)));
    return Reflect.get(window, `spotE2eTops${watched}`);
  }, line);
}

type Commented = {
  line: number;
  name: string;
  comment: string;
  open: () => Promise<void>;
  steps: Record<"scroll" | "open" | "field" | "send" | "stays", StepName>;
};

async function commentsOn(page: Page, spot: Spot, on: Commented): Promise<void> {
  const element = drawnAt(page, on.line).first();
  const field = page.getByRole("textbox", { name: `Comment on line ${on.line}` });
  const thread = page.getByRole("region", { name: `Thread on line ${on.line}`, exact: true });
  let from = 0;
  await spot.did(on.steps.scroll, async () => {
    from = await scrollNearBottom(element);
    await watchTopOf(page, on.line);
    return { top: from, window: page.viewportSize()?.height };
  });
  await spot.did(on.steps.open, on.open);
  await spot.then(on.steps.field, async () => {
    await expect(field).toBeInViewport({ ratio: 1 });
    return field.boundingBox();
  });
  await spot.did(on.steps.send, () => send(field, on.comment));
  await spot.then(on.steps.stays, async () => {
    await expectDone(thread, spot.workOf(on.name));
    const tops = await topsOf(page, on.line);
    expect(tops).toEqual([from]);
    return { from, tops };
  });
}

async function selectTextOf(words: Locator): Promise<void> {
  const box = await words.evaluate((shown) => {
    const range = document.createRange();
    range.selectNodeContents(shown);
    const [first] = range.getClientRects();
    return {
      left: first?.left ?? 0,
      right: first?.right ?? 0,
      y: ((first?.top ?? 0) + (first?.bottom ?? 0)) / 2,
    };
  });
  const page = words.page();
  await page.mouse.move(box.left, box.y);
  await page.mouse.down();
  await page.mouse.move(box.right, box.y, { steps: 5 });
  await page.mouse.up();
}

test(STAYS.title, async ({ page, spot }) => {
  await spot.did("open the page", async () => {
    await page.goto(spot.url);
  });
  await spot.did("open docs/guide.md", () => openFile(page, GUIDE));
  await commentsOn(page, spot, {
    line: LOW_LINE,
    name: ON_LOW_LINE.name,
    comment: ON_LOW_LINE.params.comment,
    open: () => drawnAt(page, LOW_LINE).click(),
    steps: {
      scroll: "scroll line 29 to near the window's bottom",
      open: "press line 29",
      field: "the field of the form on line 29 is in the window",
      send: "write the comment on line 29 and send it",
      stays: "line 29 is where it was from its form's opening to its answer",
    },
  });
  await commentsOn(page, spot, {
    line: FAR_ROW,
    name: ON_FAR_ROW.name,
    comment: ON_FAR_ROW.params.comment,
    open: () => selectTextOf(drawnAt(page, FAR_ROW).getByText(FAR_ROW_TEXT, { exact: true })),
    steps: {
      scroll: "scroll the table's row on line 96 to near the window's bottom",
      open: "select the row's text",
      field: "the field of the form on line 96 is in the window",
      send: "write the comment on line 96 and send it",
      stays: "line 96 is where it was from its form's opening to its answer",
    },
  });
});
