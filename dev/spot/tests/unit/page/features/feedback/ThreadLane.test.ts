// How the lane of a file's threads moves the page to a card: only as the user opens one, never as
// the server tells a change to a thread.
import { settle } from "../../browser";
import { afterEach, beforeEach, expect, test } from "bun:test";
import { createRouter, memoryHistory } from "@solidjs/router";
import { createComponent } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import ThreadLane from "../../../../../src/features/feedback/ThreadLane";
import { setLanguage } from "../../../../../src/i18n/language";
import { put, setAll, threadsOn, type Thread } from "../../../../../src/state/feedback";
import { mount } from "../file/mount";

const ASKED: Thread = {
  id: "t1",
  path: "README.md",
  lines: { start: 1, end: 1 },
  exchanges: [{ id: "t1", comment: "Why?", progress: "running" }],
};
const OTHER: Thread = {
  id: "t2",
  path: "README.md",
  lines: { start: 9, end: 9 },
  exchanges: [{ id: "t2", comment: "And this?", progress: "running" }],
};

// The thread of each card that the page scrolled into view, in order.
let scrolledTo: Array<string | null> = [];
const scrollIntoView = HTMLElement.prototype.scrollIntoView;
beforeEach(() => {
  scrolledTo = [];
  HTMLElement.prototype.scrollIntoView = function (this: HTMLElement) {
    scrolledTo.push(this.getAttribute("aria-label"));
  };
});
afterEach(() => {
  HTMLElement.prototype.scrollIntoView = scrollIntoView;
});

// The lane of README.md's threads, mounted under a router, as a card's answer reads the address for
// its links, with the thread `open` open, which a press on a card's row changes. As FileView does,
// it gives the open card's id as it finds the thread among the file's threads, so it reads again
// as the server tells a change to any of them.
async function show(open: string | undefined): Promise<HTMLElement> {
  setLanguage("en");
  setAll([ASKED, OTHER]);
  flush();
  const [opened, setOpened] = createSignal(open);
  const Router = createRouter({
    routes: [
      {
        path: "/",
        component: () =>
          createComponent(ThreadLane, {
            path: "README.md",
            onPick: () => {},
            get threads() {
              return threadsOn("README.md", false);
            },
            elementOf: (thread: Thread) => thread.lines?.end ?? 0,
            topOf: (element: number) => element * 20,
            get open() {
              return threadsOn("README.md", false).find((thread) => thread.id === opened())?.id;
            },
            onOpen: setOpened,
            form: undefined,
          }),
      },
    ],
    history: memoryHistory("/"),
  });
  const lane = await mount(() => createComponent(Router, {}));
  scrolledTo = [];
  return lane;
}

function answered(thread: Thread, answer: string): Thread {
  return { ...thread, exchanges: [{ ...thread.exchanges[0]!, progress: undefined, answer }] };
}

test("Given every card folded, when the user opens one, then the page scrolls that card into view", async () => {
  const lane = await show(undefined);
  [...lane.querySelectorAll<HTMLButtonElement>("button")]
    .find((button) => button.textContent?.includes("And this?"))
    ?.click();
  flush();
  await settle();
  expect(scrolledTo).toEqual(["Thread on line 9"]);
});

test("Given a card open, when the server tells an answer in another thread, then the page stays where it was", async () => {
  await show("t1");
  put(answered(OTHER, "Because."));
  flush();
  await settle();
  expect(scrolledTo).toEqual([]);
});

test("Given a card open, when the server tells an answer in its own thread, then the page stays where it was", async () => {
  await show("t1");
  put(answered(ASKED, "Because."));
  flush();
  await settle();
  expect(scrolledTo).toEqual([]);
});
