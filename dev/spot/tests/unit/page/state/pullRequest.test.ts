import { asked, commandIdAt, reply, replyTimes, settle } from "../browser";
import { expect, test } from "bun:test";
import { createEffect, createRoot, flush } from "solid-js";
import * as v from "valibot";
import { open, settle as settleResult } from "../../../../src/state/commands";
import { markChanged } from "../../../../src/state/files";
import { diffOf, pullRequest } from "../../../../src/state/pullRequest";
import { rejected } from "../../thrown";
import { withResult } from "../results";

const BASE = "0123456789abcdef0123456789abcdef01234567";

async function shown(): Promise<{ seen: unknown[]; dispose: () => void }> {
  const seen: unknown[] = [];
  open();
  reply("POST /api/commands, tree");
  const dispose = createRoot((dispose) => {
    createEffect(pullRequest, {
      effect: (value) => {
        seen.push(value);
      },
      error: (error) => {
        seen.push({ failed: v.parse(v.instance(Error), error).message });
      },
    });
    return dispose;
  });
  flush();
  await settle();
  return { seen, dispose };
}

async function answer(index: number, result: unknown): Promise<void> {
  settleResult(commandIdAt(index), result);
  await settle();
  flush();
}

test("Given the pull request's base and changed files, when a part of the page shows it, then the page asks pr and gives them", async () => {
  const { seen, dispose } = await shown();
  await answer(0, { base: BASE, paths: ["a.ts", "docs/b.md"] });
  dispose();
  expect([seen, asked.map((each) => each.body)]).toEqual([
    [{ base: BASE, paths: ["a.ts", "docs/b.md"] }],
    ['{"command":"pr","params":{}}'],
  ]);
});

test("Given the pull request shown, when a second part shows it too, then it shows the same with no new asking", async () => {
  const first = await shown();
  await answer(0, { base: BASE, paths: ["a.ts"] });
  const second = await shown();
  first.dispose();
  second.dispose();
  expect([second.seen, asked.length]).toEqual([[{ base: BASE, paths: ["a.ts"] }], 1]);
});

test("Given the pull request shown, when the server tells a change, then the page asks pr again and shows the new", async () => {
  const { seen, dispose } = await shown();
  await answer(0, { base: BASE, paths: ["a.ts"] });
  reply("POST /api/commands, tree");
  markChanged("new.ts");
  flush();
  await settle();
  await answer(1, { base: BASE, paths: ["a.ts", "new.ts"] });
  dispose();
  expect(seen).toEqual([
    { base: BASE, paths: ["a.ts"] },
    { base: BASE, paths: ["a.ts", "new.ts"] },
  ]);
});

test("Given changes while the pull request is asked, when each comes, then the page asks once more for them all and shows the last", async () => {
  const { seen, dispose } = await shown();
  replyTimes("POST /api/commands, tree", 2);
  markChanged("a.ts");
  flush();
  markChanged("b.ts");
  flush();
  await settle();
  await answer(0, { base: BASE, paths: ["a.ts"] });
  await answer(1, { base: BASE, paths: ["a.ts", "b.ts"] });
  dispose();
  expect([seen.at(-1), asked.length]).toEqual([{ base: BASE, paths: ["a.ts", "b.ts"] }, 2]);
});

test("Given the pull request being asked, when the server tells a change, then the page asks again only once the first answer comes", async () => {
  const { dispose } = await shown();
  reply("POST /api/commands, tree");
  markChanged("a.ts");
  flush();
  await settle();
  const beforeAnswer = asked.length;
  await answer(0, { base: BASE, paths: ["a.ts"] });
  const afterAnswer = asked.length;
  await answer(1, { base: BASE, paths: ["a.ts"] });
  dispose();
  expect([beforeAnswer, afterAnswer]).toEqual([1, 2]);
});

test("Given no part of the page shows the pull request, when the server tells a change, then the page asks nothing", async () => {
  const { dispose } = await shown();
  await answer(0, { base: BASE, paths: ["a.ts"] });
  dispose();
  flush();
  asked.length = 0;
  markChanged("a.ts");
  flush();
  await settle();
  expect(asked).toEqual([]);
});

test("Given the asking before failed, when the server tells a change, then the page asks pr again and shows it", async () => {
  const { seen, dispose } = await shown();
  await answer(0, { error: "spot: pr: gh can't name the base branch" });
  reply("POST /api/commands, tree");
  markChanged("a.ts");
  flush();
  await settle();
  await answer(1, { base: BASE, paths: [] });
  dispose();
  expect(seen).toEqual([
    { failed: "spot: pr: gh can't name the base branch" },
    { base: BASE, paths: [] },
  ]);
});

test("Given a branch with no pull request, when a part of the page shows it, then it fails with spot's message", async () => {
  const message = "spot: pr: gh can't name the pull request's base branch: no pull requests found";
  const { seen, dispose } = await shown();
  await answer(0, { error: message });
  dispose();
  expect(seen).toEqual([{ failed: message }]);
});

test("Given a result with no base, when a part of the page shows the pull request, then it fails, saying the base must be text and is left out", async () => {
  const { seen, dispose } = await shown();
  await answer(0, { paths: [] });
  dispose();
  expect(seen).toEqual([{ failed: 'spot: the pr result\'s "base" must be text, not left out' }]);
});

test("Given a result whose paths aren't all text, when a part of the page shows the pull request, then it fails, showing the path that isn't text and where", async () => {
  const { seen, dispose } = await shown();
  await answer(0, { base: BASE, paths: [1] });
  dispose();
  expect(seen).toEqual([
    { failed: 'spot: the pr result\'s "paths" must be a list of strings, not 1 at 0' },
  ]);
});

test("Given the diff of a file and its sides, when the page asks for it, then it asks diff by the base and the path and gives both", async () => {
  const diff = "--- a/a.ts\n+++ b/a.ts\n@@ -1 +1 @@\n-a\n+b\n";
  const sides = { old: "a\n", new: "b\n" };
  const given = await withResult(() => diffOf(BASE, "a.ts"), { diff, sides });
  expect([given, asked[0]?.body]).toEqual([
    { diff, sides },
    `{"command":"diff","params":{"base":"${BASE}","path":"a.ts"}}`,
  ]);
});

test("Given the diff of a file with no sides, when the page asks for it, then it gives the diff with no sides", async () => {
  const diff = "--- /dev/null\n+++ b/a.ts\n@@ -0,0 +1 @@\n+b\n";
  expect(await withResult(() => diffOf(BASE, "a.ts"), { diff, sides: null })).toEqual({
    diff,
    sides: null,
  });
});

test("Given a diff's result with no sides field, when the page asks for a diff, then it fails, saying the sides are left out", async () => {
  expect(await rejected(withResult(() => diffOf(BASE, "a.ts"), { diff: "" }))).toEqual({
    type: Error,
    message:
      'spot: the diff result\'s "sides" must be null or an object of the text "old" and "new", not left out',
  });
});

test("Given a diff's result whose new side isn't text, when the page asks for a diff, then it fails, showing the new side that came", async () => {
  const sides = { old: "a\n", new: 1 };
  expect(await rejected(withResult(() => diffOf(BASE, "a.ts"), { diff: "", sides }))).toEqual({
    type: Error,
    message:
      'spot: the diff result\'s "sides" must be null or an object of the text "old" and "new", not 1 at new',
  });
});

test("Given a result of null, when the page asks for a diff, then it fails, saying the diff must be text and null came", async () => {
  expect(await rejected(withResult(() => diffOf(BASE, "a.ts"), null))).toEqual({
    type: Error,
    message: 'spot: the diff result\'s "diff" must be text, not null',
  });
});
