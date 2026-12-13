import { asked, reply, settle } from "../../browser";
import { afterEach, beforeEach, expect, test } from "bun:test";
import { createRouter, memoryHistory } from "@solidjs/router";
import { createComponent } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import ThreadChat from "../../../../../src/features/feedback/ThreadChat";
import { setLanguage } from "../../../../../src/i18n/language";
import {
  type Exchange,
  hasUnseenMessage,
  type Permission,
  put,
  setAll,
  threadsOn,
  type Thread,
} from "../../../../../src/state/feedback";
import { open as openLink } from "../../../../../src/state/commands";
import { keepView } from "../../../../../src/state/view";
import { mount } from "../../mount";
import { answered, askedOn, toldMore } from "./threads";

const ASKED = askedOn(1, "t1", "Why?");
const ANSWERED = answered(ASKED, "Because.");
const OTHER = askedOn(9, "t2", "And this?");

let scrolledTo: Array<string | null> = [];
const scrollIntoView = HTMLElement.prototype.scrollIntoView;
// What the browser tells each observer of the elements it observes, as the
// [update intersection observations steps](https://www.w3.org/TR/intersection-observer/#update-intersection-observations-algo)
// say, where happy-dom tells none.
let observers: Array<(shows: boolean) => void> = [];
const Observer = globalThis.IntersectionObserver;

function entryOf(target: Element, shows: boolean): IntersectionObserverEntry {
  const box = target.getBoundingClientRect();
  return {
    target,
    isIntersecting: shows,
    intersectionRatio: shows ? 1 : 0,
    boundingClientRect: box,
    intersectionRect: box,
    rootBounds: null,
    time: performance.now(),
  };
}

beforeEach(() => {
  scrolledTo = [];
  HTMLElement.prototype.scrollIntoView = function (this: HTMLElement) {
    scrolledTo.push(this.getAttribute("aria-label"));
  };
  observers = [];
  globalThis.IntersectionObserver = class implements IntersectionObserver {
    readonly root = null;
    readonly rootMargin = "0px";
    readonly scrollMargin = "0px";
    readonly thresholds = [0];
    readonly #targets: Element[] = [];
    constructor(told: IntersectionObserverCallback) {
      observers.push((shows) =>
        told(
          this.#targets.map((target) => entryOf(target, shows)),
          this,
        ),
      );
    }
    observe(target: Element) {
      this.#targets.push(target);
    }
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  };
});
afterEach(() => {
  HTMLElement.prototype.scrollIntoView = scrollIntoView;
  globalThis.IntersectionObserver = Observer;
});

async function scroll(shows: boolean): Promise<void> {
  observers.at(-1)?.(shows);
  flush();
  await settle();
}

// Under a router, as a card's answer reads the address for its links. Its `open` finds the open
// thread among the file's threads, as ThreadLane's does, so it's read again on any thread's change.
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
  return threadsOn("README.md", false).some(hasUnseenMessage);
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

const COLOR = {
  question: "Which color do you prefer?",
  header: "Color",
  options: [
    { label: "Red", description: "A warm, bold color." },
    { label: "Blue", description: "A cool, calm color." },
  ],
  multiSelect: false,
  recommended: "Blue",
};

const CARDED: Thread = {
  ...ASKED,
  exchanges: [
    {
      id: "t1",
      comment: "Why?",
      state: "done",
      messages: [
        { id: "m1", text: "Looking at line 1." },
        { id: "m2", questions: [COLOR] },
      ],
    },
  ],
};

const lines = (): Element[] => [...document.querySelectorAll("ol > li > *")];

function lineTexts(): string[] {
  return lines().map((each) => each.textContent ?? "");
}

test("Given a comment done whose worker wrote a first word and then a card, when its card opens, then the thread shows the comment, the word, the card with Recommended on the option the worker recommends, and Done, in that order", async () => {
  await show(CARDED, true);
  const card = document.querySelector('section[aria-label="Claude Code\'s question"]');
  const options = [...(card?.querySelectorAll("label") ?? [])].map((each) => each.textContent);
  expect<unknown>([lineTexts(), options]).toEqual([
    ["Why?", "Looking at line 1.", expect.stringContaining("Which color do you prefer?"), "Done"],
    ["RedA warm, bold color.", "BlueRecommendedA cool, calm color.", "I don't know"],
  ]);
});

const PERMISSION: Permission = {
  request: "p1",
  tool: "Edit",
  input: { file_path: "README.md" },
  after: 1,
  decision: "allow",
  ended: true,
};
const PERMITTED: Thread = {
  ...ASKED,
  exchanges: [
    {
      id: "t1",
      comment: "Why?",
      state: "done",
      messages: [
        { id: "m1", text: "Looking at line 1." },
        { id: "m2", text: "Edited line 1." },
      ],
      permissions: [PERMISSION],
    },
  ],
};

test("Given a comment done whose worker asked a permission between its first word and its result, when its card opens, then the thread shows the comment, the word, the card, the result, and Done, in that order", async () => {
  await show(PERMITTED, true);
  expect<unknown>(lineTexts()).toEqual([
    "Why?",
    "Looking at line 1.",
    expect.stringContaining("Edit"),
    "Edited line 1.",
    "Done",
  ]);
});

test("Given a comment waiting, when its card opens, then the thread shows Waiting under it", async () => {
  await show({ ...ASKED, exchanges: [{ id: "t1", comment: "Why?", state: "waiting" }] }, true);
  expect(lineTexts()).toEqual(["Why?", "Waiting"]);
});

test("Given a comment being done, when its card opens, then the thread shows Doing under it", async () => {
  await show(ASKED, true);
  expect(lineTexts()).toEqual(["Why?", "Doing"]);
});

test("Given a comment whose work failed, when its card opens, then the thread shows why, Send again, and Done", async () => {
  await show(
    { ...ASKED, exchanges: [{ id: "t1", comment: "Why?", state: "done", failed: "It broke." }] },
    true,
  );
  expect(lineTexts()).toEqual([
    "Why?",
    "Claude Code couldn't finish this. It broke.",
    "Send again",
    "Done",
  ]);
});

test("Given a comment whose work the user stopped, when its card opens, then the thread says so", async () => {
  await show(
    { ...ASKED, exchanges: [{ id: "t1", comment: "Why?", state: "done", stopped: true }] },
    true,
  );
  expect(lineTexts()).toContain("You stopped Claude Code's work on this.");
});

function press(label: string): void {
  const button = [...document.querySelectorAll("button")].find(
    (each) => each.textContent === label,
  );
  button?.click();
}

test("Given the last card of a thread, when the user picks an option and sends the answer, then the page sends the option's label as a reply in the thread", async () => {
  await show(CARDED, true);
  openLink();
  reply("POST /api/commands, a comment");
  asked.length = 0;
  const blue = [...document.querySelectorAll<HTMLInputElement>("input[type=radio]")][1];
  blue?.click();
  flush();
  press("Send answer");
  await settle();
  expect(asked.map((each) => each.body)).toEqual([
    '{"command":"reply","params":{"thread":"t1","comment":"Blue"}}',
  ]);
});

test("Given a card that a reply follows, when the thread shows, then the card takes no pick and has no Send answer", async () => {
  await show(
    {
      ...CARDED,
      exchanges: [...CARDED.exchanges, { id: "r1", comment: "Blue", state: "doing" }],
    },
    true,
  );
  const card = document.querySelector('section[aria-label="Claude Code\'s question"]');
  expect([
    card?.querySelector("fieldset")?.disabled,
    [...document.querySelectorAll("button")].some((each) => each.textContent === "Send answer"),
  ]).toEqual([true, false]);
});

test("Given an open card that shows with its first word seen, when the server tells the worker's result, then the result counts as seen too", async () => {
  await show(ANSWERED, true);
  await scroll(true);
  put(toldMore(ANSWERED, "m9", "Changed it."));
  flush();
  await settle();
  expect(unseen()).toBe(false);
});

const WORKING_ON = {
  id: "t1",
  comment: "Why?",
  state: "doing",
  messages: [{ id: "m1", text: "Looking at line 1." }],
} satisfies Exchange;

const WORKING: Thread = { ...ASKED, exchanges: [WORKING_ON] };

const WROTE_AGAIN_MESSAGES = [...WORKING_ON.messages, { id: "m2", text: "Edited line 1." }];

const WROTE_AGAIN: Thread = {
  ...WORKING,
  exchanges: [{ ...WORKING_ON, messages: WROTE_AGAIN_MESSAGES }],
};

test("Given an open card that shows a worker's message, when the server tells the worker's next message in its thread, then each element shown before stays the same one, and the next message shows in a new one", async () => {
  await show(WORKING, true);
  const before = lines();
  put(WROTE_AGAIN);
  flush();
  await settle();
  expect(lines().map((each) => before.includes(each))).toEqual([true, true, false, true]);
});

test("Given an open card that shows a worker's message, when the page reads every thread again with the worker's next message, then each element shown before stays the same one, and the next message shows in a new one", async () => {
  await show(WORKING, true);
  const before = lines();
  setAll([WROTE_AGAIN]);
  flush();
  await settle();
  expect(lines().map((each) => before.includes(each))).toEqual([true, true, false, true]);
});

const ASKING: Thread = {
  ...WORKING,
  exchanges: [{ ...WORKING_ON, permissions: [PERMISSION] }],
};

test("Given an open card that shows a permission card after a worker's message, when the server tells the worker's next message in its thread, then the permission card stays the same element", async () => {
  await show(ASKING, true);
  const before = lines();
  put({
    ...ASKING,
    exchanges: [{ ...WORKING_ON, permissions: [PERMISSION], messages: WROTE_AGAIN_MESSAGES }],
  });
  flush();
  await settle();
  expect(lines().map((each) => before.includes(each))).toEqual([true, true, true, false, true]);
});
