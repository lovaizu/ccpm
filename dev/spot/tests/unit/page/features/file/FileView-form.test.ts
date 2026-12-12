import { commandIdAt, reply, settle } from "../../browser";
import { expect, test } from "bun:test";
import { createComponent } from "@solidjs/web";
import { flush } from "solid-js";
import FileView from "../../../../../src/features/file/FileView";
import { setLanguage } from "../../../../../src/i18n/language";
import { open, settle as settleResult } from "../../../../../src/state/commands";
import { setAll } from "../../../../../src/state/feedback";
import { markChanged } from "../../../../../src/state/files";
import { mount } from "./mount";

const PATH = "NOTES";

let page: HTMLElement | undefined;

async function after(act: () => void): Promise<void> {
  act();
  flush();
  await settle();
  flush();
}

async function show(lines: string[]): Promise<void> {
  setLanguage("en");
  open();
  reply("POST /api/commands, tree");
  page = await mount(() =>
    createComponent(FileView, { path: PATH, onDiff: false, onClose: () => {} }),
  );
  settleResult(commandIdAt(-1), { lines });
  await after(() => {});
}

async function change(lines: string[]): Promise<void> {
  reply("POST /api/commands, tree");
  await after(() => markChanged(PATH));
  settleResult(commandIdAt(-1), { lines });
  await after(() => {});
}

const COMMENT_FORM = 'textarea[aria-label^="Comment on"]';

const form = () => page?.querySelector<HTMLTextAreaElement>(COMMENT_FORM) ?? null;

function pick(line: number): Promise<void> {
  return after(() =>
    page?.querySelector<HTMLElement>(`button[aria-label="Line ${line}"]`)?.click(),
  );
}

function type(text: string): Promise<void> {
  return after(() => {
    const field = form();
    if (field === null) return;
    field.value = text;
    field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
  });
}

// The lane's cards in their order down the lane, the form's as "form".
function cards(): string[] {
  return [...(page?.querySelectorAll('aside[aria-label="Threads"] .absolute') ?? [])].map((card) =>
    card.querySelector(COMMENT_FORM) === null ? "thread" : "form",
  );
}

test("Given a file shown, when the user picks a line, then the comment form opens with its field holding the focus", async () => {
  await show(["a", "b"]);
  await pick(2);
  expect([form() !== null, document.activeElement === form()]).toEqual([true, true]);
});

test("Given the comment form open on a line with a draft in it, when the file changes on disk, then the form stays the same element with the draft in it", async () => {
  await show(["one", "two", "three"]);
  await pick(2);
  await type("Why two?");
  const before = form();
  await change(["zero", "one", "two", "three"]);
  expect([form() === before, form()?.value]).toEqual([true, "Why two?"]);
});

test("Given the comment form open on a line below a thread's, when the file shrinks to fewer lines than either, then the form lies first at the file's last line", async () => {
  setAll([
    {
      id: "t1",
      path: PATH,
      lines: { start: 3, end: 3 },
      exchanges: [{ id: "t1", comment: "Why three?", state: "doing" }],
    },
  ]);
  await show(["one", "two", "three", "four", "five"]);
  await pick(5);
  const before = cards();
  await change(["one", "two"]);
  expect([before, cards()]).toEqual([
    ["thread", "form"],
    ["form", "thread"],
  ]);
});
