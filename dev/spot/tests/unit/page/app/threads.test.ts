import { asked, commandIdAt, readyIn, reply } from "../browser";
import { expect, test } from "bun:test";
import { createMemo, createRoot, flush, snapshot } from "solid-js";
import * as v from "valibot";
import { countsByPath, threadsOn } from "../../../../src/features/feedback/feedback";
import {
  type Thread,
  Thread as ThreadSchema,
} from "../../../../../../plugins/spot/contract/thread";
import { REPLIED } from "../features/feedback/threads";
import { app } from "../rig";
import { rejected } from "../../thrown";

const ON_FILE: Thread = {
  id: "t2",
  path: "README.md",
  exchanges: [{ id: "t2", comment: "Title?", state: "waiting" }],
};
const OTHER = v.parse(
  ThreadSchema,
  readyIn("GET /api/events, with work kept, then 10 seconds with nothing told").threads[0],
);
const OTHER_PATH = v.parse(v.string(), OTHER.path);
const ON_DIFF: Thread = {
  id: "d1",
  path: "README.md",
  diff: true,
  lines: { start: 3, end: 3, side: "old" },
  exchanges: [
    {
      id: "d1",
      comment: "Why gone?",
      state: "done",
      messages: [{ id: "m2", text: "It was stale." }],
    },
  ],
};

test("Given threads on the page, when the server tells the list again, then the page holds only the new list", () => {
  app.threads.setAll([REPLIED, ON_FILE]);
  app.threads.setAll([OTHER]);
  flush();
  expect([
    threadsOn(app.threads.all(), "README.md", false),
    [...countsByPath(app.threads.all(), false)],
  ]).toEqual([[], [[OTHER_PATH, 1]]]);
});

test("Given a thread told opened, then changed, then resolved, when the page takes each, then it shows, changes, and leaves", () => {
  app.threads.setAll([]);
  app.threads.put(ON_FILE);
  flush();
  // As it showed then, as the page changes the thread it holds in place.
  const opened = threadsOn(app.threads.all(), "README.md", false).map((thread) => snapshot(thread));
  app.threads.put({
    ...ON_FILE,
    exchanges: [...ON_FILE.exchanges, { id: "r2", comment: "More", state: "waiting" }],
  });
  flush();
  const changed = threadsOn(app.threads.all(), "README.md", false);
  app.threads.drop("t2");
  flush();
  expect([
    opened,
    changed[0]?.exchanges.length,
    threadsOn(app.threads.all(), "README.md", false),
  ]).toEqual([[ON_FILE], 2, []]);
});

test("Given a thread told and shown, then told changed, when the server tells the same thread as first told, then it shows as first told", () => {
  const told = structuredClone(ON_FILE);
  app.threads.setAll([told]);
  flush();
  // Shown, as the page reads the thread's state.
  const dispose = createRoot((done) => {
    createMemo(() =>
      threadsOn(app.threads.all(), "README.md", false).map((thread) =>
        thread.exchanges.map((each) => each.state),
      ),
    )();
    return done;
  });
  app.threads.put({
    ...ON_FILE,
    exchanges: ON_FILE.exchanges.map((each) => ({ ...each, state: "done" })),
  });
  flush();
  app.threads.setAll([told]);
  flush();
  dispose();
  expect(threadsOn(app.threads.all(), "README.md", false)).toEqual([ON_FILE]);
});

test("Given threads held, when the server tells one that the page doesn't hold resolved, then each held stays", () => {
  app.threads.setAll([REPLIED, ON_FILE]);
  app.threads.drop("gone");
  flush();
  expect(threadsOn(app.threads.all(), "README.md", false)).toEqual([REPLIED, ON_FILE]);
});

test("Given a comment on lines, when the page sends it, then it resolves with the comment's id once the server holds it, and taken once the session takes it", async () => {
  app.commands.open();
  asked.length = 0;
  reply("POST /api/commands, a comment");
  const sent = await app.threads.comment(
    { path: "README.md", lines: { start: 1, end: 2 } },
    "Why?",
  );
  app.commands.settle(commandIdAt(0), { submitted: true });
  expect([sent.id, await sent.taken, asked[0]?.body]).toEqual([
    commandIdAt(0),
    undefined,
    '{"command":"comment","params":{"path":"README.md","start":1,"end":2,"comment":"Why?"}}',
  ]);
});

test("Given a comment on removed lines of the pull request's diff, when the page sends it, then it names the file, the diff, the lines, and their side", async () => {
  app.commands.open();
  asked.length = 0;
  reply("POST /api/commands, a comment");
  await app.threads.comment(
    { path: "README.md", lines: { start: 3, end: 4, side: "old" }, diff: true },
    "Why?",
  );
  expect(asked[0]?.body).toBe(
    '{"command":"comment","params":{"path":"README.md","diff":true,"start":3,"end":4,"side":"old","comment":"Why?"}}',
  );
});

test("Given a comment on lines with selected text, when the page sends it, then it names the file, the lines, and the text", async () => {
  app.commands.open();
  asked.length = 0;
  reply("POST /api/commands, a comment");
  await app.threads.comment(
    { path: "README.md", lines: { start: 3, end: 4, text: "the words" } },
    "Why?",
  );
  expect(asked[0]?.body).toBe(
    '{"command":"comment","params":{"path":"README.md","start":3,"end":4,"text":"the words","comment":"Why?"}}',
  );
});

test("Given a comment on the whole file, when the page sends it, then it names the file alone", async () => {
  app.commands.open();
  asked.length = 0;
  reply("POST /api/commands, a comment");
  await app.threads.comment({ path: "README.md" }, "Title?");
  expect(asked[0]?.body).toBe(
    '{"command":"comment","params":{"path":"README.md","comment":"Title?"}}',
  );
});

test("Given a question on no file, when the page sends it, then it names no file and no lines", async () => {
  app.commands.open();
  asked.length = 0;
  reply("POST /api/commands, a comment");
  await app.threads.comment({}, "Where to start?");
  expect(asked[0]?.body).toBe('{"command":"comment","params":{"comment":"Where to start?"}}');
});

test("Given a comment the session doesn't take, when its result comes, then taken fails with spot's message", async () => {
  app.commands.open();
  reply("POST /api/commands, a comment");
  const sent = await app.threads.comment({ path: "README.md" }, "Title?");
  app.commands.settle(commandIdAt(0), {
    error: "spot: Claude Code didn't take the comment: the session was stopped",
  });
  expect(await rejected(sent.taken)).toEqual({
    type: Error,
    message: "spot: Claude Code didn't take the comment: the session was stopped",
  });
});

test("Given a reply the server refuses, when the page sends it, then it fails before any id", async () => {
  app.commands.open();
  reply("POST /api/commands, refused");
  expect(await rejected(app.threads.reply("t1", "And?"))).toEqual({
    type: Error,
    message: "spot: the server returned 400: spot: a command must be JSON",
  });
});

test("Given a thread, when the page replies in it, then it sends the reply by the thread's id", async () => {
  app.commands.open();
  asked.length = 0;
  reply("POST /api/commands, a comment");
  await app.threads.reply("t1", "And?");
  expect(asked[0]?.body).toBe('{"command":"reply","params":{"thread":"t1","comment":"And?"}}');
});

test("Given a comment whose work failed, when the page sends it again, then it names the comment, and resolves with the comment's id once the server holds it", async () => {
  app.commands.open();
  asked.length = 0;
  reply("POST /api/commands, a comment");
  const sent = await app.threads.sendAgain("t1");
  expect([sent.id, asked[0]?.body]).toEqual([
    "t1",
    '{"command":"again","params":{"exchange":"t1"}}',
  ]);
});

test("Given a thread, when the page resolves it, then it deletes the thread on the server", async () => {
  reply("DELETE /api/threads/id");
  await app.threads.resolve("t1");
  expect(asked.map((each) => [each.method, each.path])).toEqual([["DELETE", "/api/threads/t1"]]);
});

test("Given an open permission request, when the page denies it, then it posts the decision for the comment's request on the server", async () => {
  reply("POST /api/permissions");
  await app.threads.permit("c1", "p1", "deny");
  expect(asked.map((each) => [each.method, each.path, each.body])).toEqual([
    ["POST", "/api/permissions", '{"id":"c1","request":"p1","decision":"deny"}'],
  ]);
});

test("Given a thread whose work is being done, when the page stops it, then it posts the stop at the thread's address on the server", async () => {
  reply("POST /api/threads/id/stop");
  await app.threads.stop("t1");
  expect(asked.map((each) => [each.method, each.path])).toEqual([["POST", "/api/threads/t1/stop"]]);
});

test("Given threads held, when one is resolved or left out of the list told again, then each that hears it is told that thread alone, until it stops hearing", () => {
  const heard: string[] = [];
  const stop = app.threads.hearGone((thread) => heard.push(thread.id));
  app.threads.setAll([REPLIED, ON_FILE, ON_DIFF]);
  app.threads.drop("t2");
  app.threads.setAll([REPLIED]);
  stop();
  app.threads.drop("t1");
  expect(heard).toEqual(["t2", "d1"]);
});
