import { app, setAll, setLanguage } from "../../rig";
import { settle } from "../../browser";
import { expect, test } from "bun:test";
import { createComponent } from "@solidjs/web";
import { flush } from "solid-js";
import {
  countsByPath,
  pathsWithUnseenMessage,
} from "../../../../../src/features/feedback/feedback";
import FileTree from "../../../../../src/features/tree/FileTree";
import type { Thread } from "../../../../../../../plugins/spot/contract/thread";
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

async function show(
  threads: Thread[],
  { paths = PATHS, onDiff = false } = {},
): Promise<HTMLElement> {
  setLanguage("en");
  setAll(threads);
  flush();
  return mount(() =>
    createComponent(FileTree, {
      paths,
      onDiff,
      get counts() {
        return countsByPath(app.threads.all(), onDiff);
      },
      get unseen() {
        return pathsWithUnseenMessage(app.threads.all(), onDiff, () => false);
      },
      picked: undefined,
      onPick: () => {},
    }),
  );
}

function rows(tree: HTMLElement): string[] {
  return [...tree.querySelectorAll('[data-slot="tree-label"]')].map((row) => row.textContent ?? "");
}

const NESTED = ["docs/guide.md", "src/page/tree/row.ts", "src/main.ts", "README.md"];
const ALL_NESTED = ["docs", "guide.md", "src", "page", "tree", "row.ts", "main.ts", "README.md"];

async function press(tree: HTMLElement, name: string): Promise<void> {
  tree.querySelector<HTMLElement>(`button[aria-label="${name}"]`)?.click();
  flush();
  await settle();
}

async function toggle(tree: HTMLElement, folder: string): Promise<void> {
  const row = [...tree.querySelectorAll<HTMLElement>('[data-slot="tree-label"]')].find(
    (each) => each.textContent === folder,
  );
  row?.querySelector<HTMLElement>('[data-slot="tree-indicator"]')?.click();
  flush();
  await settle();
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

test.each([
  ["the repository's files", false],
  ["the pull request's files", true],
])(
  "Given %s in closed folders, when the user expands all folders, then the row of each file and folder shows",
  async (_name, onDiff) => {
    const tree = await show([], { paths: NESTED, onDiff });
    await press(tree, "Expand all folders");
    expect(rows(tree)).toEqual(ALL_NESTED);
  },
);

test.each([
  ["the repository's files", false],
  ["the pull request's files", true],
])(
  "Given %s in open folders, when the user collapses all folders, then only the rows at the top show",
  async (_name, onDiff) => {
    const tree = await show([], { paths: NESTED, onDiff });
    await press(tree, "Expand all folders");
    await press(tree, "Collapse all folders");
    expect(rows(tree)).toEqual(["docs", "src", "README.md"]);
  },
);

test("Given only some folders open, when the user expands all folders, then the open ones stay open and the others open", async () => {
  const tree = await show([], { paths: NESTED });
  await toggle(tree, "src");
  await press(tree, "Expand all folders");
  expect(rows(tree)).toEqual(ALL_NESTED);
});

test("Given all folders collapsed, when the user opens a folder, then the folders in it are still closed", async () => {
  const tree = await show([], { paths: NESTED });
  await press(tree, "Expand all folders");
  await press(tree, "Collapse all folders");
  await toggle(tree, "src");
  expect(rows(tree)).toEqual(["docs", "src", "page", "main.ts", "README.md"]);
});

test("Given all folders expanded, when the user closes a folder, then closes and opens the folder around it, then the inner folder is still closed", async () => {
  const tree = await show([], { paths: NESTED });
  await press(tree, "Expand all folders");
  await toggle(tree, "page");
  await toggle(tree, "src");
  await toggle(tree, "src");
  expect(rows(tree)).toEqual(["docs", "guide.md", "src", "page", "main.ts", "README.md"]);
});

function buttons(tree: HTMLElement): (string | null)[] {
  return [...tree.querySelectorAll("button")].map((button) => button.getAttribute("aria-label"));
}

test("Given all folders closed, when the tree shows, then its one button expands all folders", async () => {
  const tree = await show([], { paths: NESTED });
  expect(buttons(tree)).toEqual(["Expand all folders"]);
});

test("Given all folders but one opened one by one, when the tree shows, then its one button still expands all folders", async () => {
  const tree = await show([], { paths: NESTED });
  for (const folder of ["src", "page", "tree"]) await toggle(tree, folder);
  expect(buttons(tree)).toEqual(["Expand all folders"]);
});

test("Given all folders but one open, when the user opens the last one, then the button collapses all folders", async () => {
  const tree = await show([], { paths: NESTED });
  for (const folder of ["src", "page", "tree", "docs"]) await toggle(tree, folder);
  expect(buttons(tree)).toEqual(["Collapse all folders"]);
});

test("Given all folders expanded, when the user closes one, then the button expands all folders again", async () => {
  const tree = await show([], { paths: NESTED });
  await press(tree, "Expand all folders");
  await toggle(tree, "page");
  expect(buttons(tree)).toEqual(["Expand all folders"]);
});

test("Given files in no folder, when the tree shows, then it has no button", async () => {
  const tree = await show([], { paths: ["README.md"] });
  expect(buttons(tree)).toEqual([]);
});
