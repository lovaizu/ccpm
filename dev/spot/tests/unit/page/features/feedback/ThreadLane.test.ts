import { feedback, put, setAll, setLanguage } from "../../rig";
import { settle } from "../../browser";
import { afterEach, beforeEach, expect, test } from "bun:test";
import { createComponent } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import type { Thread } from "../../../../../../../plugins/spot/contract/thread";
import ThreadLane from "../../../../../src/features/feedback/ThreadLane";
import { mountRoute } from "../../mount";
import { answered, askedOn } from "./threads";
import { CARD_GAP_PX } from "../../../../../src/elements/stack";

const ASKED = askedOn(1, "t1", "Why?");
const OTHER = askedOn(9, "t2", "And this?");

let scrolledTo: string[] = [];
const scrollIntoView = HTMLElement.prototype.scrollIntoView;
beforeEach(() => {
  scrolledTo = [];
  HTMLElement.prototype.scrollIntoView = function (this: HTMLElement) {
    scrolledTo.push(this.querySelector("section")?.getAttribute("aria-label") ?? "");
  };
});
afterEach(() => {
  HTMLElement.prototype.scrollIntoView = scrollIntoView;
});

const rectOf = HTMLElement.prototype.getBoundingClientRect;
const offsetHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetHeight");
const WINDOW_BOTTOM_PX = 600;
let cardPx = 200;
let windowTopPx = 0;
beforeEach(() => {
  cardPx = 200;
  windowTopPx = 0;
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    const edges = { "bottom-0": WINDOW_BOTTOM_PX, "top-10": windowTopPx };
    const [, at] = Object.entries(edges).find(([name]) => this.className.includes(name)) ?? [];
    return new DOMRect(0, at ?? 0, 0, 0);
  };
  Object.defineProperty(HTMLElement.prototype, "offsetHeight", {
    configurable: true,
    get: () => cardPx,
  });
});
afterEach(() => {
  HTMLElement.prototype.getBoundingClientRect = rectOf;
  if (offsetHeight) Object.defineProperty(HTMLElement.prototype, "offsetHeight", offsetHeight);
});

let openThread: (id: string | undefined) => void = () => {};

async function show(first?: string): Promise<HTMLElement> {
  setLanguage("en");
  setAll([ASKED, OTHER]);
  flush();
  const [open, setOpen] = createSignal(first);
  openThread = (id) => {
    setOpen(id);
    flush();
  };
  return (
    await mountRoute("/", () =>
      createComponent(ThreadLane, {
        path: "README.md",
        onPick: () => {},
        get threads() {
          return feedback().on("README.md", false);
        },
        elementOf: (thread: Thread) => thread.lines?.end ?? 0,
        topPxOf: (element: number) => element * 100,
        get open() {
          return open();
        },
        onOpen: openThread,
        form: undefined,
        feedback: feedback(),
      }),
    )
  ).shown;
}

function topsOf(lane: HTMLElement): string[] {
  return [...lane.querySelectorAll<HTMLElement>(".absolute.inset-x-0:not(.justify-center)")].map(
    (box) => box.style.top,
  );
}

const arrowsOf = (lane: HTMLElement) =>
  [...lane.querySelectorAll("button[aria-label]")]
    .map((button) => button.getAttribute("aria-label") ?? "")
    .filter((label) => label.includes("thread ("));

async function opened(id: string | undefined): Promise<void> {
  openThread(id);
  await settle();
  flush();
}

test("Given a thread whose card would reach below what shows, when the user opens it, then the card is laid whole within what shows", async () => {
  const lane = await show();
  await opened("t2");
  expect(topsOf(lane)).toEqual(["100px", `${WINDOW_BOTTOM_PX - CARD_GAP_PX - 200}px`]);
});

test("Given a thread below what shows, when the user opens a card that would reach the arrow to it, then the card is laid clear of the arrow", async () => {
  const lane = await show();
  cardPx = 500;
  await opened("t1");
  expect(topsOf(lane)[0]).toBe(`${WINDOW_BOTTOM_PX - 40 - CARD_GAP_PX - 500}px`);
});

test("Given a thread above what shows, when the user opens a card that would reach the arrow to it, then the card is laid clear of the arrow", async () => {
  windowTopPx = 300;
  const lane = await show();
  cardPx = 270;
  await opened("t2");
  expect(topsOf(lane)[1]).toBe(`${300 + 40 + CARD_GAP_PX}px`);
});

test("Given a card laid off its element, when the arrows are counted, then it counts as shown", async () => {
  const lane = await show();
  await opened("t2");
  expect(arrowsOf(lane)).toEqual([]);
});

test("Given a card laid off its element, when the user folds it, then it goes back beside its element", async () => {
  const lane = await show();
  await opened("t2");
  await opened(undefined);
  expect(topsOf(lane)).toEqual(["100px", "900px"]);
});

test("Given a card laid off its element, when an answer makes it taller, then it stays where it was laid", async () => {
  const lane = await show();
  await opened("t2");
  cardPx = 500;
  put(answered(OTHER, "Because."));
  flush();
  await settle();
  expect(topsOf(lane)).toEqual(["100px", `${WINDOW_BOTTOM_PX - CARD_GAP_PX - 200}px`]);
});

test("Given a thread open as the lane is first drawn, when it shows, then its card lies beside its element", async () => {
  const lane = await show("t2");
  expect(topsOf(lane)).toEqual(["100px", "900px"]);
});

test("Given a card below what shows, when the user presses the arrow below, then the card opens beside its element", async () => {
  const lane = await show();
  lane.querySelector<HTMLElement>('button[aria-label^="Next thread"]')?.click();
  flush();
  await settle();
  expect([topsOf(lane), scrolledTo]).toEqual([["100px", "900px"], ["Thread on line 9"]]);
});

test("Given every card folded below the view, when the server tells an answer in one of them, then the arrow below says that a new answer lies that way", async () => {
  const lane = await show();
  put(answered(OTHER, "Because."));
  flush();
  await settle();
  expect(
    [...lane.querySelectorAll("button[aria-label]")].map((button) =>
      button.getAttribute("aria-label"),
    ),
  ).toEqual([
    "Comment on the file",
    "Collapse thread",
    "Collapse thread",
    "Next thread (1 below, new answer)",
  ]);
});

test("Given one thread being done and one done with a message unseen, when the lane shows them folded, then each row shows where its thread stands, and the done one its new answer", async () => {
  const lane = await show();
  put(answered(OTHER, "Because."));
  flush();
  await settle();
  expect(
    [...lane.querySelectorAll("[data-open], button[aria-expanded]")].map((row) => row.textContent),
  ).toEqual(["line 1Why?Doing", "line 9And this?New answerDone"]);
});
