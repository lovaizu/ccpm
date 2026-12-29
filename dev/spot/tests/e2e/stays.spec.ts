import type { Locator, Page } from "@playwright/test";
import * as v from "valibot";
import {
  FAR_ROW,
  FAR_ROW_TEXT,
  GUIDE,
  INTRO_LINE,
  LOW_LINE,
  READ_TEXT,
  STAYS,
  TITLE_LINE,
  type StepName,
} from "./case";
import { expect, expectDone, send, test, type Spot } from "./harness";
import { openFile } from "./screens";

const [ON_LOW_LINE, ON_FAR_ROW, ON_RENDERED, ON_SOURCE] = STAYS.messages;
const ROOM_BELOW_PX = 24;
const STILL_PX = 1;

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

type Watched = { key: string; selector: string; text: string };

const lineAt = (line: number): Watched => ({
  key: `spotE2eTops${line}`,
  selector: `main [data-line="${line}"]`,
  text: "",
});

function watchTopOf(page: Page, watched: Watched): Promise<void> {
  return page.evaluate(({ key, selector, text }) => {
    const tops: number[] = [];
    const look = () => {
      const all = [...document.querySelectorAll(selector)];
      const shown = all.find((each) => each.textContent?.includes(text));
      const top = shown?.getBoundingClientRect().top ?? Number.NaN;
      if (!Object.is(tops.at(-1), top)) tops.push(top);
      requestAnimationFrame(look);
    };
    look();
    Object.assign(window, { [key]: tops });
  }, watched);
}

async function topsOf(page: Page, { key }: Watched): Promise<number[]> {
  const tops = await page.evaluate(async (name): Promise<unknown> => {
    await new Promise((drawn) => requestAnimationFrame(() => requestAnimationFrame(drawn)));
    return Reflect.get(window, name);
  }, key);
  return v.parse(v.array(v.number()), tops);
}

type Commented = {
  line: number;
  name: string;
  comment: string;
  open: () => Promise<void>;
  steps: Record<"scroll" | "open" | "field" | "send" | "stays", StepName>;
  asItGrows?: Record<"write" | "written" | "answered", StepName>;
};

const NINE_LINES = Array.from({ length: 9 }, (_, index) => `Line ${index + 1}`);

async function writeLines(field: Locator, lines: readonly string[]): Promise<void> {
  for (const [index, line] of lines.entries()) {
    if (index > 0) await field.press("Shift+Enter");
    await field.pressSequentially(line);
  }
}

async function expectWholeInWindow(part: Locator) {
  await expect(part).toBeInViewport({ ratio: 1 });
  return part.boundingBox();
}

async function commentsOn(page: Page, spot: Spot, on: Commented): Promise<void> {
  const element = drawnAt(page, on.line).first();
  const field = page.getByRole("textbox", { name: `Comment on line ${on.line}` });
  const thread = page.getByRole("region", { name: `Thread on line ${on.line}`, exact: true });
  let from = 0;
  await spot.did(on.steps.scroll, async () => {
    from = await scrollNearBottom(element);
    await watchTopOf(page, lineAt(on.line));
    return { top: from, window: page.viewportSize()?.height };
  });
  await spot.did(on.steps.open, on.open);
  await spot.then(on.steps.field, () => expectWholeInWindow(field));
  if (on.asItGrows !== undefined) {
    await spot.did(on.asItGrows.write, () => writeLines(field, NINE_LINES));
    await spot.then(on.asItGrows.written, () => expectWholeInWindow(field));
  }
  await spot.did(on.steps.send, () => send(field, on.comment));
  await spot.then(on.steps.stays, async () => {
    await expectDone(thread, spot.workOf(on.name));
    const tops = await topsOf(page, lineAt(on.line));
    expect(tops).toEqual([from]);
    return { from, tops };
  });
  if (on.asItGrows !== undefined) {
    await spot.then(on.asItGrows.answered, () => expectWholeInWindow(thread));
  }
}

type Changed = {
  line: number;
  name: string;
  comment: string;
  key: string;
  steps: Record<"open" | "send" | "scroll" | "stays", StepName>;
};

function numberOf(line: Locator): Promise<number> {
  return line.evaluate((shown) => Number(shown.getAttribute("data-line")));
}

async function readsAsAChangeLands(page: Page, spot: Spot, on: Changed): Promise<void> {
  const read = page.locator("main [data-line]").filter({ hasText: READ_TEXT }).first();
  const watched = { key: on.key, selector: "main [data-line]", text: READ_TEXT };
  const field = page.getByRole("textbox", { name: `Comment on line ${on.line}` });
  const thread = page.getByRole("region", { name: `Thread on line ${on.line}`, exact: true });
  let from = { top: 0, line: 0 };
  await spot.did(on.steps.open, () => drawnAt(page, on.line).first().click());
  await spot.did(on.steps.send, () => send(field, on.comment));
  await spot.did(on.steps.scroll, async () => {
    await read.evaluate((shown) => shown.scrollIntoView({ block: "center" }));
    from = { top: await topOf(read), line: await numberOf(read) };
    await watchTopOf(page, watched);
    return from;
  });
  await spot.then(on.steps.stays, async () => {
    await expectDone(thread, spot.workOf(on.name));
    await expect.poll(() => numberOf(read)).toBeGreaterThan(from.line);
    const tops = await topsOf(page, watched);
    expect(tops.filter((top) => !(Math.abs(top - from.top) < STILL_PX))).toEqual([]);
    return { from, to: await numberOf(read), tops };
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
    asItGrows: {
      write: "write nine lines in the form on line 29",
      written: "the field of the form on line 29 is in the window with its nine lines",
      answered: "the thread on line 29 is in the window with its answer",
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
  await readsAsAChangeLands(page, spot, {
    line: INTRO_LINE,
    name: ON_RENDERED.name,
    comment: ON_RENDERED.params.comment,
    key: "spotE2eReadRendered",
    steps: {
      open: "press line 3",
      send: "write the comment on line 3 and send it",
      scroll: "scroll down to read the answer about links",
      stays: "the line read stays as lines are added above it, rendered",
    },
  });
  await spot.did("show the guide's source", () =>
    page.getByRole("radio", { name: "Source" }).click(),
  );
  await readsAsAChangeLands(page, spot, {
    line: TITLE_LINE,
    name: ON_SOURCE.name,
    comment: ON_SOURCE.params.comment,
    key: "spotE2eReadSource",
    steps: {
      open: "press line 1",
      send: "write the comment on line 1 and send it",
      scroll: "scroll down the source to read the answer about links",
      stays: "the line read stays as lines are added above it, as source",
    },
  });
});
