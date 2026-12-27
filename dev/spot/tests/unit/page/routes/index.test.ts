import {
  answerRead,
  asked,
  commandIdAt,
  commandIdsOf,
  notices,
  refuseRead,
  reply,
} from "../browser";
import { expect, test } from "bun:test";
import * as v from "valibot";
import type { Thread } from "../../../../../../plugins/spot/contract/thread";
import { after, mountRoute } from "../mount";
import { markChanged, open, put, restoreView, setAll, setLanguage, settleResult } from "../rig";
import { passagesAsked, PassageSent, replyToTranslation } from "../translating";

let page: HTMLElement | undefined;

async function show(path: string | undefined, lines: string[] = ["one", "two"]) {
  setLanguage("en");
  open();
  const { shown, history } = await mountRoute(path === undefined ? "/" : `/?path=${path}`);
  page = shown;
  if (path !== undefined) {
    answerRead({ lines }, "/api/file");
    await after(() => {});
  }
  return history;
}

function buttonNamed(name: string): HTMLElement | undefined {
  return [...document.querySelectorAll<HTMLElement>("button")].findLast(
    (button) => button.textContent === name || button.getAttribute("aria-label") === name,
  );
}

const field = () => page?.querySelector<HTMLTextAreaElement>("textarea") ?? null;

function press(name: string): Promise<void> {
  return after(() => buttonNamed(name)?.click());
}

function type(text: string): Promise<void> {
  return after(() => {
    const area = field();
    if (area === null) return;
    area.value = text;
    area.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
  });
}

async function openFile(
  history: Awaited<ReturnType<typeof show>>,
  path: string,
  lines = ["one", "two"],
): Promise<void> {
  await after(() => history.set({ value: `/?path=${path}` }));
  answerRead({ lines }, "/api/file");
  await after(() => {});
}

test("Given a comment half written on a file's line, when the user opens another file and then the first again, then the form opens on the line with the text in it", async () => {
  const history = await show("a.txt");
  await press("Line 2");
  await type("Why two?");
  await openFile(history, "b.txt");
  const elsewhere = field();
  await openFile(history, "a.txt");
  await press("Line 2");
  expect([elsewhere, field()?.value]).toEqual([null, "Why two?"]);
});

test("Given a comment half written, when the user cancels it and opens the form again, then the field is empty", async () => {
  await show("a.txt");
  await press("Line 2");
  await type("Why two?");
  await press("Cancel");
  await press("Line 2");
  expect(field()?.value).toBe("");
});

const WHOLE = "# 見出し\n\n段落です。".split("\n");

test("Given a file whose translation failed, when the user turns Translate off and on again, then what failed goes again, and the user is told again why", async () => {
  const error = "spot: Claude Sonnet didn't translate the passage: rate limited";
  replyToTranslation(3);
  await show("docs/a.txt", WHOLE);
  const toggle = () => page?.querySelector<HTMLElement>('[data-slot="toggle"]') ?? null;
  const told = (await notices()).length;
  const fail = async () => {
    settleResult(commandIdsOf("passage").at(-1) ?? "", { error });
    for (const id of commandIdsOf("names")) settleResult(id, { names: [] });
    await after(() => {});
  };
  await after(() => toggle()?.click());
  await fail();
  const first = passagesAsked();
  await after(() => toggle()?.click());
  replyToTranslation(3);
  await after(() => toggle()?.click());
  const again = passagesAsked().slice(first.length);
  await fail();
  const blocksOf = (bodies: unknown[]) =>
    v.parse(v.array(PassageSent), bodies).map(({ params }) => params.blocks);
  expect([blocksOf(again), (await notices()).slice(told).map(({ title }) => title)]).toEqual([
    blocksOf(first),
    [error, error],
  ]);
});

const DONE: Thread[] = ["t1", "t2", "t3"].map((id) => ({
  id,
  path: "a.txt",
  exchanges: [{ id, comment: "Why?", state: "done" }],
}));

test("Given three done threads, one of which the server can't delete, when the user clears them, then the user is told how many stay and why", async () => {
  setAll(DONE);
  await show("a.txt");
  reply("DELETE /api/threads/id", "DELETE /api/threads/id, none", "DELETE /api/threads/id");
  await press("Clear comments");
  await press("Clear comments");
  expect([
    (await notices()).at(-1)?.title,
    asked.filter((each) => each.method === "DELETE").length,
  ]).toEqual([
    "spot: couldn't delete 1 of 3 threads: spot: the server returned 404: spot: no such thread on the page",
    3,
  ]);
});

test.each([
  { lane: "a file", path: "a.txt" },
  { lane: "no file", path: undefined },
])(
  "Given a worker's message with an image and a link to a heading, in the lane of $lane, when its thread is open, then the image shows and the link opens the file it names",
  async ({ path }) => {
    const thread: Thread = {
      id: "t1",
      ...(path !== undefined && { path }),
      exchanges: [
        {
          id: "t1",
          comment: "Show me",
          state: "done",
          messages: [{ id: "m1", text: "![A diagram](docs/a.svg)\n\n[Setup](guide.md#setup)" }],
        },
      ],
    };
    setAll([thread]);
    restoreView({
      seen: [],
      ...(path !== undefined && { picked: path }),
      open: { kind: "thread", id: "t1" },
    });
    reply("GET /api/images, an SVG");
    const history = await show(path);
    await after(() => {});
    const image = page?.querySelector("img");
    await after(() => page?.querySelector<HTMLElement>('a[href^="?path=guide.md"]')?.click());
    // The address follows once the file that it names is read.
    answerRead({ lines: ["# Setup"] }, "/api/file");
    await after(() => {});
    expect([image?.getAttribute("src")?.startsWith("blob:"), image?.alt, history.get()]).toEqual([
      true,
      "A diagram",
      "/?path=guide.md",
    ]);
  },
);

test("Given a reply half written, when the file then can't be read, then the file's pane alone shows why, and the lane keeps the thread and the text", async () => {
  setAll(DONE.slice(0, 1));
  restoreView({ seen: [], picked: "a.txt", open: { kind: "thread", id: "t1" } });
  await show("a.txt");
  await type("And the rest?");
  await after(() => markChanged("a.txt"));
  const why = refuseRead("GET /api/file, a binary file", "/api/file");
  await after(() => {});
  const lane = page?.querySelector('aside[aria-label="Threads"]');
  expect([
    page?.textContent?.includes(why),
    lane?.textContent?.includes(why),
    lane?.textContent?.includes("Why?"),
    field()?.value,
  ]).toEqual([true, false, true, "And the rest?"]);
});

const BASE = "0123456789abcdef0123456789abcdef01234567";

const DIFF = {
  diff: "diff --git a/a.txt b/a.txt\n@@ -1 +1 @@\n-one\n+uno\n",
  sides: { old: "one\n", new: "uno\n" },
};

async function showDiff(path: string) {
  const history = await show(undefined);
  await after(() => history.set({ value: `/?path=${path}&mode=pr` }));
  answerRead({ base: BASE, paths: ["a.txt", "b.txt"] }, "/api/pull-request");
  await after(() => {});
  answerRead(DIFF, "/api/diff");
  await after(() => {});
  return history;
}

test("Given a file's diff and a comment written, when the file changes and the comment is sent while the pull request is read again, then the form closes and the comment shows in its thread", async () => {
  await showDiff("a.txt");
  await press("Comment on the file");
  await type("Why one?");
  await after(() => markChanged("a.txt"));
  reply("POST /api/commands, a comment");
  await press("Send to Claude Code");
  const id = commandIdAt(0);
  const exchanges = [{ id, comment: "Why one?", state: "waiting" as const }];
  await after(() => put({ id, path: "a.txt", diff: true, exchanges }));
  const lane = page?.querySelector('aside[aria-label="Threads"]');
  expect([field()?.value, lane?.textContent?.includes("Why one?")]).toEqual(["", true]);
});

test("Given a diff shown and the pull request read again as a file changes, when the user opens another file, then its diff is asked for at once", async () => {
  const history = await showDiff("a.txt");
  await after(() => markChanged("a.txt"));
  await after(() => history.set({ value: "/?path=b.txt&mode=pr" }));
  expect(asked.map((each) => each.path)).toContain(`/api/diff?base=${BASE}&path=b.txt`);
});

test("Given a reply half written, when the user opens another file and then the first again, then the reply's field holds the text", async () => {
  setAll(DONE.slice(0, 1));
  restoreView({ seen: [], picked: "a.txt", open: { kind: "thread", id: "t1" } });
  const history = await show("a.txt");
  await type("And the rest?");
  await openFile(history, "b.txt");
  await openFile(history, "a.txt");
  await press("line 2");
  await after(() => page?.querySelector<HTMLElement>('[data-slot="fold-trigger"]')?.click());
  expect(field()?.value).toBe("And the rest?");
});

const ASKED: Thread = {
  id: "t1",
  path: "a.txt",
  exchanges: [
    {
      id: "t1",
      comment: "Which?",
      state: "done",
      messages: [
        {
          id: "m1",
          questions: [
            {
              question: "Which color?",
              header: "Color",
              multiSelect: false,
              recommended: "Blue",
              options: [
                { label: "Blue", description: "The sky's" },
                { label: "Red", description: "The rose's" },
              ],
            },
          ],
        },
      ],
    },
  ],
};

test("Given an option picked on a card, when the user opens another file and then the first again, then the option stays picked", async () => {
  setAll([ASKED]);
  restoreView({ seen: [], picked: "a.txt", open: { kind: "thread", id: "t1" } });
  const history = await show("a.txt");
  const blue = () => page?.querySelector<HTMLInputElement>('input[type="radio"]');
  await after(() => blue()?.click());
  await openFile(history, "b.txt");
  await openFile(history, "a.txt");
  await after(() => page?.querySelector<HTMLElement>('[data-slot="fold-trigger"]')?.click());
  expect(blue()?.checked).toBe(true);
});
