import { asked, idOf, reply, settle } from "../browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { open, settle as settleResult } from "../../../../src/state/commands";
import { markChanged } from "../../../../src/state/files";
import { diffOf, pullRequest } from "../../../../src/state/pullRequest";
import { rejected } from "../../thrown";
import { withResult } from "../results";

const BASE = "0123456789abcdef0123456789abcdef01234567";
const TREE = idOf("POST /api/commands, tree");

// Has the server tell a change to a file, as the page then reads the pull request again.
function changed(): void {
  markChanged("src/pr.ts");
  flush();
}

test("Given the pull request's base and changed files, when the page asks for it, then it asks pr and gives them", async () => {
  changed();
  const pr = await withResult(pullRequest, { base: BASE, paths: ["a.ts", "docs/b.md"] });
  expect([pr, asked.map((each) => each.body)]).toEqual([
    { base: BASE, paths: ["a.ts", "docs/b.md"] },
    ['{"command":"pr","params":{}}'],
  ]);
});

test("Given the pull request asked, when the page asks again with no change since, then it gives the same with no new asking", async () => {
  changed();
  const first = await withResult(pullRequest, { base: BASE, paths: ["a.ts"] });
  asked.length = 0;
  expect([await pullRequest(), asked]).toEqual([first, []]);
});

test("Given the pull request asked, when a change comes and the page asks again, then it asks pr again and gives the new", async () => {
  changed();
  await withResult(pullRequest, { base: BASE, paths: ["a.ts"] });
  changed();
  expect(await withResult(pullRequest, { base: BASE, paths: ["a.ts", "new.ts"] })).toEqual({
    base: BASE,
    paths: ["a.ts", "new.ts"],
  });
});

test("Given changes while the pull request is asked, when the page asks at each, then it asks once more for them all and gives each the last", async () => {
  changed();
  open();
  reply("POST /api/commands, tree");
  const first = pullRequest();
  await settle();
  changed();
  const second = pullRequest();
  changed();
  const third = pullRequest();
  asked.length = 0;
  reply("POST /api/commands, tree");
  settleResult(TREE, { base: BASE, paths: ["a.ts"] });
  await settle();
  settleResult(TREE, { base: BASE, paths: ["a.ts", "b.ts"] });
  const last = { base: BASE, paths: ["a.ts", "b.ts"] };
  expect([await first, await second, await third, asked.length]).toEqual([
    { base: BASE, paths: ["a.ts"] },
    last,
    last,
    1,
  ]);
});

test("Given the asking before failed, when a change comes and the page asks again, then it asks pr again", async () => {
  changed();
  await rejected(withResult(pullRequest, { error: "spot: pr: gh can't name the base branch" }));
  changed();
  expect(await withResult(pullRequest, { base: BASE, paths: [] })).toEqual({
    base: BASE,
    paths: [],
  });
});

test("Given a branch with no pull request, when the page asks for it, then it fails with spot's message", async () => {
  changed();
  const message = "spot: pr: gh can't name the pull request's base branch: no pull requests found";
  expect(await rejected(withResult(pullRequest, { error: message }))).toEqual({
    type: Error,
    message,
  });
});

test("Given a result with no base, when the page asks for the pull request, then it fails, saying the result has no base", async () => {
  changed();
  expect(await rejected(withResult(pullRequest, { paths: [] }))).toEqual({
    type: Error,
    message: 'spot: the pr result has no "base" text',
  });
});

test("Given a result whose paths aren't all text, when the page asks for the pull request, then it fails, saying the result has no list", async () => {
  changed();
  expect(await rejected(withResult(pullRequest, { base: BASE, paths: [1] }))).toEqual({
    type: Error,
    message: 'spot: the pr result has no "paths" list of strings',
  });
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

test("Given a diff's result with no sides field, when the page asks for a diff, then it fails, saying the result has no sides", async () => {
  expect(await rejected(withResult(() => diffOf(BASE, "a.ts"), { diff: "" }))).toEqual({
    type: Error,
    message: 'spot: the diff result has no "sides" of null or of "old" and "new" text',
  });
});

test("Given a diff's result whose new side isn't text, when the page asks for a diff, then it fails, saying the result has no sides", async () => {
  const sides = { old: "a\n", new: 1 };
  expect(await rejected(withResult(() => diffOf(BASE, "a.ts"), { diff: "", sides }))).toEqual({
    type: Error,
    message: 'spot: the diff result has no "sides" of null or of "old" and "new" text',
  });
});

test("Given a result of null, when the page asks for a diff, then it fails, saying the result has no diff", async () => {
  expect(await rejected(withResult(() => diffOf(BASE, "a.ts"), null))).toEqual({
    type: Error,
    message: 'spot: the diff result has no "diff" text',
  });
});
