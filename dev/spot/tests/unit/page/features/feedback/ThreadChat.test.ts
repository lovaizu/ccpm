import { feedback, open as openLink, put, setAll, setLanguage, shownPage } from "../../rig";
import { asked, reply, settle } from "../../browser";
import { afterEach, beforeEach, expect, test } from "bun:test";
import { createComponent } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import ThreadChat from "../../../../../src/features/feedback/ThreadChat";
import { hasUnseenMessage } from "../../../../../src/features/feedback/feedback";
import type {
  Exchange,
  Permission,
  Thread,
} from "../../../../../../../plugins/spot/contract/thread";
import { mountRoute } from "../../mount";
import { answered, askedOn, toldMore } from "./threads";

const ASKED = askedOn(1, "t1", "Why?");
const ANSWERED = answered(ASKED, "Because.");
const OTHER = askedOn(9, "t2", "And this?");

let scrolledTo: Array<string | null> = [];
const scrollIntoView = HTMLElement.prototype.scrollIntoView;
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

async function show(
  thread: Thread,
  open: boolean,
  others: Thread[] = [],
): Promise<(open: boolean) => void> {
  setLanguage("en");
  setAll([thread, ...others]);
  flush();
  const [opened, setOpened] = createSignal(open ? thread.id : undefined);
  const current = () =>
    feedback()
      .on("README.md", false)
      .find((each) => each.id === thread.id);
  await mountRoute("/", () =>
    createComponent(ThreadChat, {
      get thread() {
        return current() ?? thread;
      },
      get open() {
        return (
          feedback()
            .on("README.md", false)
            .find((each) => each.id === opened())?.id === thread.id
        );
      },
      feedback: feedback(),
    }),
  );
  scrolledTo = [];
  return (now) => {
    setOpened(now ? thread.id : undefined);
    flush();
  };
}

function unseen(): boolean {
  return feedback()
    .on("README.md", false)
    .some((thread) => hasUnseenMessage(thread, shownPage().view.isSeen));
}

test("US3. Given a folded card, when the user opens it, then the page scrolls that card into view", async () => {
  const open = await show(OTHER, false, [ASKED]);
  open(true);
  await settle();
  expect(scrolledTo).toEqual(["Thread on line 9"]);
});

test("US3. Given a card open, when the server tells an answer in another thread, then the page stays where it was", async () => {
  await show(ASKED, true, [OTHER]);
  put(answered(OTHER, "Because."));
  flush();
  await settle();
  expect(scrolledTo).toEqual([]);
});

test("US3. Given a card open, when the server tells an answer in its own thread, then the page stays where it was", async () => {
  await show(ASKED, true, [OTHER]);
  put(answered(ASKED, "Because."));
  flush();
  await settle();
  expect(scrolledTo).toEqual([]);
});

test("US3. Given a card open, when the server tells an answer in its thread, then the card's own list goes to its newest message", async () => {
  const scrollTo = HTMLElement.prototype.scrollTo;
  const listsScrolled: string[] = [];
  HTMLElement.prototype.scrollTo = function (this: HTMLElement) {
    listsScrolled.push(this.tagName);
  };
  await show(ASKED, true);
  listsScrolled.length = 0;
  put(answered(ASKED, "Because."));
  flush();
  await settle();
  HTMLElement.prototype.scrollTo = scrollTo;
  expect(listsScrolled).toEqual(["OL"]);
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
