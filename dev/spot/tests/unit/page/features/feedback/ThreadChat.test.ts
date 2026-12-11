// How an open card counts its answers as seen: only while its messages show, so that the thread's
// new-answer mark stays until the user sees the answer.
import { settle } from "../../browser";
import { afterEach, beforeEach, expect, test } from "bun:test";
import { createRouter, memoryHistory } from "@solidjs/router";
import { createComponent } from "@solidjs/web";
import { flush } from "solid-js";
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

// What the browser tells each observer of whether its element shows in the window, as happy-dom
// tells none.
type Told = (entries: Array<{ isIntersecting: boolean }>) => void;
let observers: Told[] = [];
const Observer = globalThis.IntersectionObserver;
beforeEach(() => {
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
  globalThis.IntersectionObserver = Observer;
});

/** Has the browser tell that the card's messages show in the window where `shows`, else not. */
async function scroll(shows: boolean): Promise<void> {
  observers.at(-1)?.([{ isIntersecting: shows }]);
  flush();
  await settle();
}

// The open card of the thread on README.md, `thread` as the server last told it, with no answer
// seen yet, under a router, as a card's answer reads the address for its links.
async function show(thread: Thread): Promise<void> {
  setLanguage("en");
  keepView({ seen: [] });
  setAll([thread]);
  flush();
  const Router = createRouter({
    routes: [
      {
        path: "/",
        component: () =>
          createComponent(ThreadChat, {
            get thread() {
              return threadsOn("README.md", false)[0] ?? thread;
            },
            open: true,
          }),
      },
    ],
    history: memoryHistory("/"),
  });
  await mount(() => createComponent(Router, {}));
}

function unseen(): boolean {
  return hasUnseenAnswer(threadsOn("README.md", false)[0]!);
}

test("Given an open card that shows, when the server tells the answer in its thread, then the answer counts as seen", async () => {
  await show(ASKED);
  await scroll(true);
  put(ANSWERED);
  flush();
  await settle();
  expect(unseen()).toBe(false);
});

test("Given an open card scrolled out of view, when the server tells the answer in its thread, then the answer stays unseen", async () => {
  await show(ASKED);
  await scroll(false);
  put(ANSWERED);
  flush();
  await settle();
  expect(unseen()).toBe(true);
});

test("Given an open card out of view with an answer unseen, when the user scrolls it into view, then the answer counts as seen once it shows", async () => {
  await show(ANSWERED);
  await scroll(false);
  const before = unseen();
  await scroll(true);
  expect([before, unseen()]).toEqual([true, false]);
});
