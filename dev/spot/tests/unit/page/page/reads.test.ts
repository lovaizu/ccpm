import { answerRead, asked, notices, refuseRead, settle } from "../browser";
import { afterEach, expect, test } from "bun:test";
import { createComponent, render } from "@solidjs/web";
import { type Accessor, createEffect, flush } from "solid-js";
import * as v from "valibot";
import { LanguageContext } from "../../../../src/i18n/words";
import { makeReads, type Reads } from "../../../../src/page/reads";
import { app, markChanged } from "../rig";

const BASE = "0123456789abcdef0123456789abcdef01234567";

const shown: Array<() => void> = [];
afterEach(() => {
  for (const dispose of shown.splice(0)) dispose();
});

async function pass(): Promise<void> {
  flush();
  await settle();
  flush();
}

// What `read` gives, as a part of the page that shows it reads it, each value and failure in turn.
async function showing<T>(
  reads: Reads,
  read: (reads: Reads) => Accessor<T>,
  seen: unknown[] = [],
): Promise<{ seen: unknown[]; dispose: () => void }> {
  const dispose = render(() => {
    createEffect(read(reads), {
      effect: (value) => {
        seen.push(value);
      },
      error: (error) => {
        seen.push({ failed: v.parse(v.instance(Error), error).message });
      },
    });
    return null;
  }, document.createElement("div"));
  shown.push(dispose);
  await pass();
  return { seen, dispose };
}

async function makePageReads(): Promise<Reads> {
  let made: Reads | undefined;
  shown.push(
    render(
      () =>
        createComponent(LanguageContext, {
          value: app.language,
          get children() {
            made = makeReads(app.client, app.changes);
            return null;
          },
        }),
      document.createElement("div"),
    ),
  );
  await pass();
  if (made === undefined) throw new Error("the page made no reads");
  return made;
}

async function answer(body: unknown, path?: Parameters<typeof answerRead>[1]): Promise<void> {
  answerRead(body, path);
  await pass();
}

async function change(path: string | undefined): Promise<void> {
  markChanged(path);
  await pass();
}

const askedPaths = () => asked.map((each) => each.path).filter((path) => path !== "/api/keys");

test("Given a file shown, when the server tells a change to it, then it's read again, and not at a change to another", async () => {
  const reads = await makePageReads();
  const { seen } = await showing(reads, (each) => each.lines(() => "a.md"));
  await answer({ lines: ["one"] });
  await change("b.md");
  await change("a.md");
  await answer({ lines: ["two"] });
  expect([seen, askedPaths()]).toEqual([
    [["one"], ["two"]],
    ["/api/file?path=a.md", "/api/file?path=a.md"],
  ]);
});

test("Given a file shown, when the link opens again, then it's read again", async () => {
  const reads = await makePageReads();
  await showing(reads, (each) => each.lines(() => "a.md"));
  await answer({ lines: ["one"] });
  await change(undefined);
  expect(askedPaths().length).toBe(2);
});

test("Given a file that left the page, when the server tells a change to it, then it isn't read again", async () => {
  const reads = await makePageReads();
  const { dispose } = await showing(reads, (each) => each.lines(() => "a.md"));
  await answer({ lines: ["one"] });
  dispose();
  await change("a.md");
  expect(askedPaths().length).toBe(1);
});

test("Given the files of the repository shown, when the server tells a change to a file, then they stay, and as the link opens again they're read again", async () => {
  const reads = await makePageReads();
  const { seen } = await showing(reads, (each) => each.paths(false));
  await answer({ paths: ["a.md"] });
  await change("new.md");
  const before = askedPaths().length;
  await change(undefined);
  await answer({ paths: ["a.md", "new.md"] });
  expect([before, seen]).toEqual([1, [["a.md"], ["a.md", "new.md"]]]);
});

test("Given the pull request's files and a diff shown, when the server tells a change, then the pull request is read once for both", async () => {
  const reads = await makePageReads();
  const files = await showing(reads, (each) => each.paths(true));
  const diff = await showing(reads, (each) => each.diff(() => "a.ts"));
  await answer({ base: BASE, paths: ["a.ts"] });
  const patch = { diff: "", sides: { old: "", new: "" } };
  await answer(patch);
  await change("new.ts");
  await answer({ base: BASE, paths: ["a.ts", "new.ts"] });
  expect([files.seen, diff.seen, askedPaths()]).toEqual([
    [["a.ts"], ["a.ts", "new.ts"]],
    [patch],
    ["/api/pull-request", `/api/diff?base=${BASE}&path=a.ts`, "/api/pull-request"],
  ]);
});

test("Given changes while the pull request is read, when each comes, then the page reads it once more for them all", async () => {
  const reads = await makePageReads();
  await showing(reads, (each) => each.paths(true));
  await change("a.ts");
  await change("b.ts");
  const meanwhile = askedPaths().length;
  await answer({ base: BASE, paths: [] });
  await answer({ base: BASE, paths: ["a.ts"] });
  expect([meanwhile, askedPaths().length]).toEqual([1, 2]);
});

test("Given no part of the page shows the pull request, when the server tells a change, then the page reads nothing", async () => {
  const reads = await makePageReads();
  const { dispose } = await showing(reads, (each) => each.paths(true));
  await answer({ base: BASE, paths: [] });
  dispose();
  flush();
  asked.length = 0;
  await change("a.ts");
  expect(askedPaths()).toEqual([]);
});

test("Given the pull request's files shown and then left, when they show again, then they're read anew", async () => {
  const reads = await makePageReads();
  const first = await showing(reads, (each) => each.paths(true));
  await answer({ base: BASE, paths: ["a.ts"] });
  first.dispose();
  flush();
  const again = await showing(reads, (each) => each.paths(true));
  await answer({ base: BASE, paths: ["b.ts"] });
  expect(again.seen.at(-1)).toEqual(["b.ts"]);
});

test("Given the server refuses the pull request, when a change comes, then the page shows the server's words, then reads it again and shows it", async () => {
  const reads = await makePageReads();
  const { seen } = await showing(reads, (each) => each.paths(true));
  const why = refuseRead("GET /api/pull-request, gh failed");
  await pass();
  await change("a.ts");
  await answer({ base: BASE, paths: ["a.ts"] });
  expect(seen).toEqual([{ failed: why }, ["a.ts"]]);
});

test("Given an HTML file's address shown, when the server tells a change to the file, then the address stays, and as the link opens again it's read again", async () => {
  const reads = await makePageReads();
  const { seen } = await showing(reads, (each) => each.htmlAddress(() => "a.html"));
  await answer({ address: "/html/x/a.html" });
  await change("a.html");
  const before = askedPaths().length;
  await change(undefined);
  expect([seen, before, askedPaths().length]).toEqual([["/html/x/a.html"], 1, 2]);
});

const press = (key: string, more: KeyboardEventInit = {}) =>
  new KeyboardEvent("keydown", { key, ...more });

test("Given the keys not read yet, when Enter is pressed, then it does nothing and no key is shown", async () => {
  const reads = await makePageReads();
  expect([reads.actionOf(press("Enter")), reads.keysShown()]).toEqual([
    undefined,
    { send: [], newline: [] },
  ]);
});

test("Given Claude Code's default keys, when Enter, Shift+Enter, Ctrl+J and a letter are pressed, then Enter sends, the other two break a line, and the letter does nothing", async () => {
  const reads = await makePageReads();
  await answer({ submit: ["enter"], newline: ["shift+enter", "ctrl+j"] }, "/api/keys");
  expect([
    reads.actionOf(press("Enter")),
    reads.actionOf(press("Enter", { shiftKey: true })),
    reads.actionOf(press("j", { ctrlKey: true })),
    reads.actionOf(press("a")),
    reads.actionOf(press("Enter", { isComposing: true })),
    reads.keysShown(),
  ]).toEqual([
    "send",
    "newline",
    "newline",
    undefined,
    undefined,
    { send: ["\u2066Enter\u2069"], newline: ["\u2066Shift+Enter\u2069", "\u2066Ctrl+J\u2069"] },
  ]);
});

test("Given keys that can't be read, when the page reads them, then the user is told why and that the button sends until a reload", async () => {
  await makePageReads();
  const why = refuseRead("GET /api/keys, unreadable keybindings", "/api/keys");
  await pass();
  expect((await notices()).at(-1)).toEqual({
    type: "error",
    title: `spot: can't read Claude Code's keybindings. Until you fix them and reload, send with the button under the field: ${why}`,
  });
});
