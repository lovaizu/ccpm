import { restoreView, setAll } from "../../rig";
import { bodiesAsked, reply } from "../../browser";
import { expect, test } from "bun:test";
import type { Thread } from "../../../../../../../plugins/spot/contract/thread";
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

function marked(): string[] {
  return [
    ...(page?.querySelectorAll('button[aria-label^="Line "][aria-pressed="true"]') ?? []),
  ].map((number) => number.getAttribute("aria-label") ?? "");
}

test("Given a file shown, when the user picks a line, then the comment form opens with its field holding the focus", async () => {
  await show(["a", "b"]);
  await pick(2);
  expect([form() !== null, document.activeElement === form()]).toEqual([true, true]);
});

test("Given a file shown, when the user picks a line, then the field takes the focus asking for no scroll", async () => {
  await show(["a", "b"]);
  const focus = HTMLElement.prototype.focus;
  const asked: (FocusOptions | undefined)[] = [];
  HTMLElement.prototype.focus = function (this: HTMLElement, options?: FocusOptions) {
    if (this instanceof HTMLTextAreaElement) asked.push(options);
    focus.call(this, options);
  };
  await pick(2);
  HTMLElement.prototype.focus = focus;
  expect(asked).toEqual([{ preventScroll: true }]);
});

test("Given a sent comment's thread open, when a fix adds lines above its line, then its reply field stays the same element", async () => {
  setAll([{ ...OLDER_THREAD, lines: { start: 2, end: 2, seen: "1\tone\n2\ttwo" } }]);
  restoreView({ seen: [], picked: PATH, open: { kind: "thread", id: "older" } });
  await show(["one", "two", "three"]);
  const field = () => page?.querySelector('textarea[aria-label^="Reply"]');
  const before = field();
  await change(["new", "one", "two", "three"]);
  expect([before !== null, field() === before]).toEqual([true, true]);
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

async function send(): Promise<unknown> {
  reply("POST /api/commands, tree");
  await after(() =>
    [...(page?.querySelectorAll("button") ?? [])]
      .find((button) => button.textContent === "Send to Claude Code")
      ?.click(),
  );
  return bodiesAsked().at(-1);
}

function textAt(line: number): Node {
  const walker = document.createTreeWalker(
    page?.querySelector(`[data-line="${line}"]`) ?? document.body,
    NodeFilter.SHOW_TEXT,
  );
  let last: Node | null = null;
  while (walker.nextNode() !== null) last = walker.currentNode;
  if (last === null) throw new Error(`the file shows no text on line ${line}`);
  return last;
}

test("Given lines 5 to 30 selected, when the user sends a comment on them, then it carries the three lines on each side of the first and of the last alone, a line past 500 characters cut with a mark", async () => {
  const lines = Array.from({ length: 40 }, (_, index) =>
    index === 1 ? "a".repeat(501) : `line ${index + 1}`,
  );
  await show(lines);
  getSelection()?.setBaseAndExtent(textAt(5), 0, textAt(30), 4);
  await after(() => textAt(30).parentElement?.click());
  await type("Why all these?");
  const sent = await send();
  getSelection()?.removeAllRanges();
  const seen = [2, 3, 4, 5, 6, 7, 8, 27, 28, 29, 30, 31, 32, 33].map(
    (number) => `${number}\t${number === 2 ? `${"a".repeat(500)}…` : `line ${number}`}`,
  );
  expect(sent).toMatchObject({
    params: { start: 5, end: 30, seen: seen.join("\n") },
  });
});

const OLDER_THREAD: Thread = {
  id: "older",
  path: PATH,
  lines: { start: 3, end: 3 },
  exchanges: [{ id: "older", comment: "An older one", state: "done" }],
};

test("Given the comment form open on a line, when a fix adds lines above it, then the mark and the form move to where the line now lies", async () => {
  setAll([OLDER_THREAD]);
  await show(["one", "two", "three", "four"]);
  await pick(2);
  const before = [marked(), cards()];
  await change(["new", "new too", "one", "two", "three", "four"]);
  expect([before, [marked(), cards()]]).toEqual([
    [["Line 2"], ["form", "thread"]],
    [["Line 4"], ["thread", "form"]],
  ]);
});

test("Given a sent comment's thread open, when a fix adds lines above its line, then the mark and the card move to where the line now lies", async () => {
  setAll([
    OLDER_THREAD,
    {
      id: "sent",
      path: PATH,
      lines: { start: 2, end: 2, seen: "1\tone\n2\ttwo\n3\tthree\n4\tfour" },
      exchanges: [{ id: "sent", comment: "The sent one", state: "doing" }],
    },
  ]);
  restoreView({ seen: [], picked: PATH, open: { kind: "thread", id: "sent" } });
  const order = () =>
    [...(page?.querySelectorAll('aside[aria-label="Threads"] .absolute') ?? [])].map((card) =>
      card.textContent.includes("The sent one") ? "sent" : "older",
    );
  await show(["one", "two", "three", "four"]);
  const before = [marked(), order()];
  await change(["new", "new too", "one", "two", "three", "four"]);
  expect([before, [marked(), order()]]).toEqual([
    [["Line 2"], ["sent", "older"]],
    [["Line 4"], ["older", "sent"]],
  ]);
});

test("Given the comment form open on a line whose words lie in several places, when a fix adds lines above it, then the mark moves to the one whose lines around it are those the user saw", async () => {
  await show(["a:", "  on: true", "b:", "  on: true", "c:", "  on: true"]);
  await pick(4);
  await change(["z:", "  on: true", "a:", "  on: true", "b:", "  on: true", "c:", "  on: true"]);
  expect(marked()).toEqual(["Line 6"]);
});

test("Given the comment form open on a line, when a fix adds a line above it and rewrites the line itself, then the mark moves to the rewritten line", async () => {
  await show(["one", "two", "three", "four", "five"]);
  await pick(3);
  await change(["new", "one", "two", "3", "four", "five"]);
  expect(marked()).toEqual(["Line 4"]);
});
