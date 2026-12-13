import { settle } from "../../browser";
import { expect, test } from "bun:test";
import { createComponent } from "@solidjs/web";
import { flush } from "solid-js";
import FileTree from "../../../../../src/features/tree/FileTree";
import { setLanguage } from "../../../../../src/i18n/language";
import { setAll, type Thread } from "../../../../../src/state/feedback";
import { mount } from "../../mount";

const PATHS = ["docs/guide.md", "README.md"];

function threadOn(path: string, answer?: string): Thread {
  return {
    id: path,
    path,
    lines: { start: 1, end: 1 },
    exchanges: [
      answer === undefined
        ? { id: path, comment: "Why?", state: "doing" }
        : {
            id: path,
            comment: "Why?",
            state: "done",
            messages: [{ id: `${path}-m1`, text: answer }],
          },
    ],
  };
}

async function show(threads: Thread[]): Promise<HTMLElement> {
  setLanguage("en");
  setAll(threads);
  flush();
  return mount(() =>
    createComponent(FileTree, {
      paths: PATHS,
      onDiff: false,
      picked: undefined,
      onPick: () => {},
    }),
  );
}

function rows(tree: HTMLElement): string[] {
  return [...tree.querySelectorAll('[data-slot="tree-label"]')].map((row) => row.textContent ?? "");
}

async function toggleDocs(tree: HTMLElement): Promise<void> {
  tree.querySelector<HTMLElement>('[data-slot="tree-indicator"]')?.click();
  flush();
  await settle();
}

test("Given a closed folder that holds a file with an unresolved thread, when the tree shows, then the folder's row says it has unresolved threads", async () => {
  const tree = await show([threadOn("docs/guide.md")]);
  expect(rows(tree)).toEqual(["docs Has unresolved threads", "README.md"]);
});

test("Given a closed folder that holds a file with an unresolved thread, when the user opens it, then the folder's row says nothing and the file's row says its count", async () => {
  const tree = await show([threadOn("docs/guide.md")]);
  await toggleDocs(tree);
  expect(rows(tree)).toEqual(["docs", "guide.md1 1 unresolved thread", "README.md"]);
});

test("Given an open folder that holds a file with an unresolved thread, when the user closes it, then the folder's row says again that it has unresolved threads", async () => {
  const tree = await show([threadOn("docs/guide.md")]);
  await toggleDocs(tree);
  await toggleDocs(tree);
  expect(rows(tree)).toEqual(["docs Has unresolved threads", "README.md"]);
});

test("Given a closed folder that holds a file with a new answer, when the tree shows, then the folder's row says it has a new answer", async () => {
  const tree = await show([threadOn("docs/guide.md", "Because.")]);
  expect(rows(tree)).toEqual(["docs Has a new answer", "README.md"]);
});

test("Given a closed folder that holds a file with a new answer, when the user opens it, then the folder's row says nothing and the file's row says its count and the new answer", async () => {
  const tree = await show([threadOn("docs/guide.md", "Because.")]);
  await toggleDocs(tree);
  expect(rows(tree)).toEqual(["docs", "guide.md1 1 unresolved thread New answer", "README.md"]);
});

test("Given an open folder that holds a file with a new answer, when the user closes it, then the folder's row says again that it has a new answer", async () => {
  const tree = await show([threadOn("docs/guide.md", "Because.")]);
  await toggleDocs(tree);
  await toggleDocs(tree);
  expect(rows(tree)).toEqual(["docs Has a new answer", "README.md"]);
});

test("Given a file at the top with a new answer, when the tree shows, then the file's row says its count and the new answer", async () => {
  const tree = await show([threadOn("README.md", "Because.")]);
  expect(rows(tree)).toEqual(["docs", "README.md1 1 unresolved thread New answer"]);
});
