import { fromApp, open, setLanguage } from "../rig";
import { answerRead, refuseRead } from "../browser";
import { expect, test } from "bun:test";
import { createRouter, memoryHistory } from "@solidjs/router";
import { createComponent } from "@solidjs/web";
import SpotLayout from "../../../../src/layouts/SpotLayout";
import { after, mount } from "../mount";

async function show(address = "/"): Promise<HTMLElement> {
  setLanguage("en");
  open();
  const component = () => createComponent(SpotLayout, { ...fromApp(), children: "the file" });
  const history = memoryHistory(address);
  const Router = createRouter({ routes: [{ path: "/", component }], history });
  return mount(() => createComponent(Router, {}));
}

async function answer(body: unknown): Promise<void> {
  answerRead(body);
  await after(() => {});
}

function hideButton(page: HTMLElement): HTMLElement | undefined {
  return [...page.querySelectorAll<HTMLElement>("button")].find((button) =>
    button.getAttribute("aria-label")?.endsWith(" file list"),
  );
}

function shownIn(page: HTMLElement) {
  const button = hideButton(page);
  return {
    button: button?.getAttribute("aria-label"),
    hidesWithTree: button?.closest("#files") !== null,
    focused: button !== undefined && document.activeElement === button,
  };
}

test.each([
  { given: "shown", presses: 1, then: "shows", button: "Show file list" },
  { given: "hidden by its button", presses: 2, then: "hides", button: "Hide file list" },
])(
  "Given the file tree $given, when the user presses its button, then the button stays outside the tree's pane, still focused, and $then the tree at the next press",
  async ({ presses, button }) => {
    const page = await show();
    await answer({ paths: ["docs/guide.md"] });
    hideButton(page)?.focus();
    for (let press = 0; press < presses; press++) await after(() => hideButton(page)?.click());
    expect(shownIn(page)).toEqual({ button, hidesWithTree: false, focused: true });
  },
);

const treeText = (page: HTMLElement) => page.querySelector("nav")?.textContent;

test("Given the files not yet answered, when the page shows, then the hide button shows with the word that they load", async () => {
  const page = await show();
  expect([treeText(page), shownIn(page).button]).toEqual(["Loading files", "Hide file list"]);
});

test("Given a refusal of the files, when it comes, then the hide button shows with the reason", async () => {
  const page = await show();
  const why = refuseRead("GET /api/tree, git failed", "/api/tree");
  await after(() => {});
  expect([treeText(page), shownIn(page).button]).toEqual([why, "Hide file list"]);
});

test("Given a pull request with no changes, when it shows, then the hide button shows with the word that it has none", async () => {
  const page = await show("/?mode=pr");
  await answer({ base: "0123456789abcdef0123456789abcdef01234567", paths: [] });
  expect([treeText(page), shownIn(page).button]).toEqual([
    "Your pull request changes no file yet.",
    "Hide file list",
  ]);
});
