import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Locator, Page } from "@playwright/test";
import { ADDED, PR_DIFF, PR_RENDERED, REMOVED } from "./case";
import {
  addedLineOf,
  exchangeOf,
  expect,
  expectDoing,
  expectDone,
  expectNoReload,
  expectStand,
  openMarked,
  send,
  test,
  type Spot,
} from "./harness";

const [ON_REMOVED, ON_ADDED] = PR_DIFF.messages;

type Place = { start: number; side: "old" | "new" };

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

async function offsetOf(row: Locator, line: Locator): Promise<number> {
  const [card, number] = [await row.boundingBox(), await line.boundingBox()];
  if (card === null || number === null) throw new Error("the thread or its line isn't shown");
  return card.y - number.y;
}

// The lane puts the open thread's card at its element's top, and a thread beside another element
// lies an element's height or more away.
async function expectBeside(row: Locator, line: Locator): Promise<number> {
  const height = (await line.boundingBox())?.height ?? 0;
  expect(height).toBeGreaterThan(0);
  await expect.poll(async () => Math.abs(await offsetOf(row, line))).toBeLessThan(height);
  return offsetOf(row, line);
}

type Shown = { element: Locator; field: Locator; thread: Locator; row: Locator };

function shownOf(view: View, page: Page, place: Place): Shown {
  const named = `line ${place.start} of the ${place.side} side`;
  return {
    element: view.elementOf(page, place),
    field: page.getByRole("textbox", { name: `Comment on ${named}` }),
    thread: page.getByRole("region", { name: `Thread on ${named}` }),
    row: page.getByRole("button", { name: new RegExp(`^${named}`) }),
  };
}

async function reviewIn(view: View, page: Page, spot: Spot): Promise<void> {
  const before = readFileSync(join(spot.project, ADDED.path), "utf-8").split("\n");
  const removed = shownOf(view, page, REMOVED);
  const added = shownOf(view, page, ADDED);
  const onRemoved = spot.workOf(ON_REMOVED.name);
  const onAdded = spot.workOf(ON_ADDED.name);
  await spot.did("open the page", () => openMarked(page, spot.url));
  await spot.did("switch to PR", () => page.getByRole("radio", { name: "PR" }).click());
  await spot.did("open README.md's diff", () =>
    page.getByRole("treeitem", { name: new RegExp(`^${REMOVED.path}`) }).click(),
  );
  await view.show(spot, page);
  await spot.did("press the removed line 10", () =>
    view.numberOf(removed.element, REMOVED).click(),
  );
  await spot.did("write the comment on the removed line and send it", () =>
    send(removed.field, ON_REMOVED.params.comment),
  );
  await spot.then(
    "the removed line's comment shows Doing, with its worker's first word, in the thread beside the line",
    async () => {
      const doing = await expectDoing(exchangeOf(removed.thread, 0), onRemoved);
      return { ...doing, offset: await expectBeside(removed.row, removed.element) };
    },
  );
  await spot.did("press the added line 7", () => view.numberOf(added.element, ADDED).click());
  await spot.did("write the comment on the added line and send it", () =>
    send(added.field, ON_ADDED.params.comment),
  );
  await spot.then(
    "the added line's comment shows Waiting beside its line, while the removed line's folded row shows Doing",
    async () => {
      const waits = await expectStand(exchangeOf(added.thread, 0), "Waiting");
      const works = await expectStand(removed.row, "Doing");
      return { added: waits, removed: works, offset: await expectBeside(added.row, added.element) };
    },
  );
  await spot.then(
    "the added line's comment shows its first word and result beside its line, and Done",
    async () => {
      const done = await expectDone(exchangeOf(added.thread, 0), onAdded);
      return { ...done, offset: await expectBeside(added.row, added.element) };
    },
  );
  await spot.then("the fix shows in the diff with no reload", async () => {
    const line = addedLineOf(onAdded, ADDED.path, before);
    await expect(view.addedOf(page, line)).toHaveCount(1);
    return { line, load: await expectNoReload(page) };
  });
  await spot.did("open the removed line's thread", () => removed.row.click());
  await spot.then(
    "the removed line's comment shows its result beside its line, and Done",
    async () => {
      const done = await expectDone(exchangeOf(removed.thread, 0), onRemoved);
      return { ...done, offset: await expectBeside(removed.row, removed.element) };
    },
  );
}

test(PR_DIFF.title, ({ page, spot }) => reviewIn(UNIFIED, page, spot));

test(PR_RENDERED.title, ({ page, spot }) => reviewIn(RENDERED, page, spot));
