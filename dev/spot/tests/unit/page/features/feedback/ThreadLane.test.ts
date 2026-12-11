// How the lane of a file's threads marks where an answer the user hasn't seen lies: the arrow at
// its edge says that a new answer lies that way.
import { settle } from "../../browser";
import { expect, test } from "bun:test";
import { createRouter, memoryHistory } from "@solidjs/router";
import { createComponent } from "@solidjs/web";
import { flush } from "solid-js";
import ThreadLane from "../../../../../src/features/feedback/ThreadLane";
import { setLanguage } from "../../../../../src/i18n/language";
import { put, setAll, threadsOn, type Thread } from "../../../../../src/state/feedback";
import { mount } from "../file/mount";
import { answered, askedOn } from "./threads";

const ASKED = askedOn(1, "t1", "Why?");
const OTHER = askedOn(9, "t2", "And this?");

// The lane of README.md's threads, every card folded, mounted under a router, as a card's answer
// reads the address for its links.
async function show(): Promise<HTMLElement> {
  setLanguage("en");
  setAll([ASKED, OTHER]);
  flush();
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
            open: undefined,
            onOpen: () => {},
            form: undefined,
          }),
      },
    ],
    history: memoryHistory("/"),
  });
  return mount(() => createComponent(Router, {}));
}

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
    "Next thread (2 below, new answer)",
  ]);
});
