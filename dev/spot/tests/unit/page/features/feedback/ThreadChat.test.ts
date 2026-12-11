// How an open card moves the page and counts its answers as seen: it scrolls the page to itself
// only as the user opens it, never as the server tells a change to a thread, and counts its answers
// as seen only while its messages show, so that the thread's new-answer mark stays until the user
// sees the answer.
import { settle } from "../../browser";
import { afterEach, beforeEach, expect, test } from "bun:test";
import { createRouter, memoryHistory } from "@solidjs/router";
import { createComponent } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import ThreadChat from "../../../../../src/features/feedback/ThreadChat";
import { setLanguage } from "../../../../../src/i18n/language";
import {
  hasUnseenAnswer,
  put,
  setAll,
  threadsOn,
  type Thread,
} from "../../../../../src/state/feedback";
import { keepView } from "../../../../../src/state/view";
import { mount } from "../file/mount";
import { answered, askedOn } from "./threads";

const ASKED = askedOn(1, "t1", "Why?");
const ANSWERED = answered(ASKED, "Because.");
const OTHER = askedOn(9, "t2", "And this?");

// The thread of each card that the page scrolled into view, in order.
let scrolledTo: Array<string | null> = [];
const scrollIntoView = HTMLElement.prototype.scrollIntoView;
// What the browser tells each observer of whether its element shows in the window, as the
// [update intersection observations steps](https://www.w3.org/TR/intersection-observer/#update-intersection-observations-algo)
// say, where happy-dom tells none.
type Told = (entries: Array<{ isIntersecting: boolean }>) => void;
let observers: Told[] = [];
const Observer = globalThis.IntersectionObserver;
beforeEach(() => {
  scrolledTo = [];
  HTMLElement.prototype.scrollIntoView = function (this: HTMLElement) {
    scrolledTo.push(this.getAttribute("aria-label"));
  };
  observers = [];
  globalThis.IntersectionObserver = class {
    constructor(told: Told) {
      observers.push(told);
    }
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  } as unknown as typeof IntersectionObserver;
});
afterEach(() => {
  HTMLElement.prototype.scrollIntoView = scrollIntoView;
  globalThis.IntersectionObserver = Observer;
});

/** Has the browser tell that the card's messages show in the window where `shows`, else not. */
async function scroll(shows: boolean): Promise<void> {
  observers.at(-1)?.([{ isIntersecting: shows }]);
  flush();
  await settle();
}

// The card of `thread`, as the server last told it, among it and `others` on README.md, with no
// answer seen yet, under a router, as a card's answer reads the address for its links. It is open
// where `open` is true, and the function it gives opens or folds it, as a press on its row does. As
// ThreadLane does, the card is open as the open thread's id, found among the file's threads, is its
// own, so it reads that again as the server tells a change to any of them.
async function show(
  thread: Thread,
  open: boolean,
  others: Thread[] = [],
): Promise<(open: boolean) => void> {
  setLanguage("en");
  keepView({ seen: [] });
  setAll([thread, ...others]);
  flush();
  const [opened, setOpened] = createSignal(open ? thread.id : undefined);
  const current = () => threadsOn("README.md", false).find((each) => each.id === thread.id);
  const Router = createRouter({
    routes: [
      {
        path: "/",
        component: () =>
          createComponent(ThreadChat, {
            get thread() {
              return current() ?? thread;
            },
            get open() {
              return (
                threadsOn("README.md", false).find((each) => each.id === opened())?.id === thread.id
              );
            },
          }),
      },
    ],
    history: memoryHistory("/"),
  });
  await mount(() => createComponent(Router, {}));
  scrolledTo = [];
  return (now) => {
    setOpened(now ? thread.id : undefined);
    flush();
  };
}

function unseen(): boolean {
  return hasUnseenAnswer(threadsOn("README.md", false)[0]!);
}

test("Given a folded card, when the user opens it, then the page scrolls that card into view", async () => {
  const open = await show(OTHER, false, [ASKED]);
  open(true);
  await settle();
  expect(scrolledTo).toEqual(["Thread on line 9"]);
});

test("Given a card open, when the server tells an answer in another thread, then the page stays where it was", async () => {
  await show(ASKED, true, [OTHER]);
  put(answered(OTHER, "Because."));
  flush();
  await settle();
  expect(scrolledTo).toEqual([]);
});

test("Given a card open, when the server tells an answer in its own thread, then the page stays where it was", async () => {
  await show(ASKED, true, [OTHER]);
  put(answered(ASKED, "Because."));
  flush();
  await settle();
  expect(scrolledTo).toEqual([]);
});

test("Given an open card that shows, when the server tells the answer in its thread, then the answer counts as seen", async () => {
  await show(ASKED, true);
  await scroll(true);
  put(ANSWERED);
  flush();
  await settle();
  expect(unseen()).toBe(false);
});

test("Given an open card scrolled out of view, when the server tells the answer in its thread, then the answer stays unseen", async () => {
  await show(ASKED, true);
  await scroll(false);
  put(ANSWERED);
  flush();
  await settle();
  expect(unseen()).toBe(true);
});

test("Given an open card out of view with an answer unseen, when the user scrolls it into view, then the answer counts as seen once it shows", async () => {
  await show(ANSWERED, true);
  await scroll(false);
  const before = unseen();
  await scroll(true);
  expect([before, unseen()]).toEqual([true, false]);
});
