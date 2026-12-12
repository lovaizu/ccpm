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

// Under a router, as a card's answer reads the address for its links.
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
            topPxOf: (element: number) => element * 20,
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

test("Given one thread being done and one done with a message unseen, when the lane shows them folded, then each row shows where its thread stands, and the done one its new answer", async () => {
  const lane = await show();
  put(answered(OTHER, "Because."));
  flush();
  await settle();
  expect(
    [...lane.querySelectorAll("[data-open], button[aria-expanded]")].map((row) => row.textContent),
  ).toEqual(["line 1Why?Doing", "line 9And this?New answerDone"]);
});
