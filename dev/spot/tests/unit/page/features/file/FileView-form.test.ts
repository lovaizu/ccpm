import { bodiesAsked, reply } from "../../browser";
import { expect, test } from "bun:test";
import { setAll } from "../../../../../src/state/feedback";
import { after } from "../../mount";
import { changeFile, showFile } from "./shownFile";

const PATH = "NOTES";

let page: HTMLElement | undefined;

async function show(lines: string[]): Promise<void> {
  page = await showFile(PATH, lines);
}

const change = (lines: string[]) => changeFile(PATH, lines);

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

test("Given the comment form open on a line, when the file changes under it and the user sends the comment, then the comment carries the lines from three before its own to three after as they stood at the pick, each after its number", async () => {
  await show(["one", "two", "three", "four", "five", "six", "seven", "eight", "nine"]);
  await pick(5);
  await type("Why five?");
  await change(["zero", "one", "2", "3", "4", "5", "6", "7", "8", "9"]);
  reply("POST /api/commands, tree");
  await after(() =>
    [...(page?.querySelectorAll("button") ?? [])]
      .find((button) => button.textContent === "Send to Claude Code")
      ?.click(),
  );
  expect(bodiesAsked().at(-1)).toEqual({
    command: "comment",
    params: {
      path: PATH,
      start: 5,
      end: 5,
      seen: "2\ttwo\n3\tthree\n4\tfour\n5\tfive\n6\tsix\n7\tseven\n8\teight",
      comment: "Why five?",
    },
  });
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
