import { commandIdAt, reply } from "../browser";
import { expect, test } from "bun:test";
import { createRouter, memoryHistory } from "@solidjs/router";
import { createComponent } from "@solidjs/web";
import { setLanguage } from "../../../../src/i18n/language";
import FilesBeside from "../../../../src/layouts/FilesBeside";
import { open, settle as settleResult } from "../../../../src/state/commands";
import { restorePreferences } from "../../../../src/state/preferences";
import { after, mount } from "../mount";

async function show(address = "/"): Promise<HTMLElement> {
  setLanguage("en");
  restorePreferences({ language: "en" });
  open();
  reply("POST /api/commands, tree");
  const component = () => createComponent(FilesBeside, { children: "the file" });
  const history = memoryHistory(address);
  const Router = createRouter({ routes: [{ path: "/", component }], history });
  return mount(() => createComponent(Router, {}));
}

async function answer(result: unknown): Promise<void> {
  settleResult(commandIdAt(-1), result);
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

test("Given the file tree shown, when the user presses its hide button, then the button stays outside the tree's pane, still focused, and shows the tree at the next press", async () => {
  const page = await show();
  await answer({ paths: ["docs/guide.md"] });
  hideButton(page)?.focus();
  reply("PUT /api/preferences");
  await after(() => hideButton(page)?.click());
  expect(shownIn(page)).toEqual({
    button: "Show file list",
    hidesWithTree: false,
    focused: true,
  });
});

test("Given the file tree hidden by its button, when the user presses the button again, then the button, still focused, hides the tree at the next press", async () => {
  const page = await show();
  await answer({ paths: ["docs/guide.md"] });
  hideButton(page)?.focus();
  reply("PUT /api/preferences", "PUT /api/preferences");
  await after(() => hideButton(page)?.click());
  await after(() => hideButton(page)?.click());
  expect(shownIn(page)).toEqual({
    button: "Hide file list",
    hidesWithTree: false,
    focused: true,
  });
});

const treeText = (page: HTMLElement) => page.querySelector("nav")?.textContent;

test("Given the files not yet answered, when the page shows, then the hide button shows with the word that they load", async () => {
  const page = await show();
  expect([treeText(page), shownIn(page).button]).toEqual(["Loading files", "Hide file list"]);
});

test("Given a refusal of the files, when it comes, then the hide button shows with the reason", async () => {
  const page = await show();
  await answer({ error: "git failed" });
  expect([treeText(page), shownIn(page).button]).toEqual(["git failed", "Hide file list"]);
});

test("Given a pull request with no changes, when it shows, then the hide button shows with the word that it has none", async () => {
  const page = await show("/?mode=pr");
  await answer({ base: "0123456789abcdef0123456789abcdef01234567", paths: [] });
  expect([treeText(page), shownIn(page).button]).toEqual([
    "Your pull request changes no file yet.",
    "Hide file list",
  ]);
});
