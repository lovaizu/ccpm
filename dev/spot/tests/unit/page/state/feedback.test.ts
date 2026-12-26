import { asked, commandIdAt, readyIn, reply, settle } from "../browser";
import { expect, test } from "bun:test";
import * as v from "valibot";
import { createMemo, createRoot, flush, snapshot } from "solid-js";
import { open, settle as settleResult } from "../../../../src/state/commands";
import {
  permit,
  comment,
  countsByPath,
  drop,
  hasUnseenMessage,
  pathsWithUnseenMessage,
  put,
  reply as replyIn,
  resolve,
  resolveAll,
  seeMessages,
  sendAgain,
  setAll,
  stateOfThread,
  stop,
  threadOf,
  threadsOf,
  threadsOn,
  type State,
} from "../../../../src/state/feedback";
import { keptView, restoreView } from "../../../../src/state/view";
import { Thread } from "../../../../../../plugins/spot/contract/thread";
import { rejected, thrown } from "../../thrown";
import { toldMore } from "../features/feedback/threads";

const ANSWERED: Thread = {
  id: "t1",
  path: "README.md",
  lines: { start: 1, end: 1 },
  exchanges: [
    { id: "t1", comment: "Why?", state: "done", messages: [{ id: "m1", text: "Because." }] },
    { id: "r1", comment: "And?", state: "doing" },
  ],
};
const ON_FILE: Thread = {
  id: "t2",
  path: "README.md",
  exchanges: [{ id: "t2", comment: "Title?", state: "waiting" }],
};
const OTHER = v.parse(
  Thread,
  readyIn("GET /api/events, with work kept, then 10 seconds with nothing told").threads[0],
);
const OTHER_PATH = v.parse(v.string(), OTHER.path);
const QUESTION: Thread = {
  id: "q1",
  exchanges: [{ id: "q1", comment: "Where to start?", state: "waiting" }],
};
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

test("Given a thread on a file's lines and one on its diff, when the page reads the threads on the diff, then the diff's alone show", () => {
  setAll([ANSWERED, ON_DIFF]);
  flush();
  expect(threadsOn("README.md", true)).toEqual([ON_DIFF]);
});

test("Given a thread on a file's lines and one on its diff, when the page reads the threads on the file, then the file's alone show", () => {
  setAll([ANSWERED, ON_DIFF]);
  flush();
  expect(threadsOn("README.md", false)).toEqual([ANSWERED]);
});

test("Given a question on no file and a thread on a diff, when the page reads the questions in PR mode, then the question shows", () => {
  setAll([QUESTION, ON_DIFF]);
  flush();
  expect(threadsOn(undefined, true)).toEqual([QUESTION]);
});

test("Given threads on a file and on its diff, when the page counts the threads on the diff, then it counts the diff's alone", () => {
  setAll([ANSWERED, ON_FILE, ON_DIFF]);
  flush();
  expect([...countsByPath(true)]).toEqual([["README.md", 1]]);
});

test("Given a message not yet seen on a diff and none on the files, when the page lists the files with a new message on the diff, then it lists the diff's file", () => {
  restoreView({ seen: ["m1"] });
  setAll([ANSWERED, ON_DIFF]);
  flush();
  expect([[...pathsWithUnseenMessage(true)], [...pathsWithUnseenMessage(false)]]).toEqual([
    ["README.md"],
    [],
  ]);
});

test("Given the threads the server tells as the stream stands, when the page takes them, then each file's threads and counts show, and messages seen of threads gone are forgotten", async () => {
  restoreView({ seen: ["m1", "gone"] });
  reply("PUT /api/view");
  setAll([ANSWERED, ON_FILE, OTHER]);
  flush();
  await settle();
  expect([
    threadsOn("README.md", false),
    threadsOn(OTHER_PATH, false),
    [...countsByPath(false)],
    keptView().seen,
  ]).toEqual([
    [ANSWERED, ON_FILE],
    [OTHER],
    [
      ["README.md", 2],
      [OTHER_PATH, 1],
    ],
    ["m1"],
  ]);
});

test("Given a question on no file among threads on files, when the page takes them, then the questions alone show with no file, and no file counts the question", () => {
  setAll([ANSWERED, QUESTION, OTHER]);
  flush();
  expect([
    threadsOn(undefined, false),
    threadsOn("README.md", false),
    [...countsByPath(false)],
  ]).toEqual([
    [QUESTION],
    [ANSWERED],
    [
      ["README.md", 1],
      [OTHER_PATH, 1],
    ],
  ]);
});

test("Given threads on the page, when the server tells the list again, then the page holds only the new list", () => {
  setAll([ANSWERED, ON_FILE]);
  setAll([OTHER]);
  flush();
  expect([threadsOn("README.md", false), [...countsByPath(false)]]).toEqual([
    [],
    [[OTHER_PATH, 1]],
  ]);
});

test("Given no list, when the page takes it as the threads, then it refuses, saying they must be a list and showing what came", () => {
  expect(thrown(() => threadsOf({}))).toEqual({
    type: Error,
    message: "spot: the server's threads must be a list, not {}",
  });
});

test("Given a list holding a thread whose id is empty, when the page takes it, then it refuses, showing the empty id and where", () => {
  expect(thrown(() => threadsOf([{ id: "" }]))).toEqual({
    type: Error,
    message:
      'spot: each thread from the server must be of the form that spot\'s server writes, not "" at id',
  });
});

test("Given a thread told opened, then changed, then resolved, when the page takes each, then it shows, changes, and leaves", () => {
  setAll([]);
  put(ON_FILE);
  flush();
  // As it showed then, as the page changes the thread it holds in place.
  const opened = threadsOn("README.md", false).map((thread) => snapshot(thread));
  put({
    ...ON_FILE,
    exchanges: [...ON_FILE.exchanges, { id: "r2", comment: "More", state: "waiting" }],
  });
  flush();
  const changed = threadsOn("README.md", false);
  drop("t2");
  flush();
  expect([opened, changed[0]?.exchanges.length, threadsOn("README.md", false)]).toEqual([
    [ON_FILE],
    2,
    [],
  ]);
});

test("Given a thread told and shown, then told changed, when the server tells the same thread as first told, then it shows as first told", () => {
  const told = structuredClone(ON_FILE);
  setAll([told]);
  flush();
  // Shown, as the page reads the thread's state.
  const dispose = createRoot((done) => {
    createMemo(() =>
      threadsOn("README.md", false).map((thread) => thread.exchanges.map((each) => each.state)),
    )();
    return done;
  });
  put({ ...ON_FILE, exchanges: ON_FILE.exchanges.map((each) => ({ ...each, state: "done" })) });
  flush();
  setAll([told]);
  flush();
  dispose();
  expect(threadsOn("README.md", false)).toEqual([ON_FILE]);
});

test("Given threads held, when the server tells one that the page doesn't hold resolved, then each held stays", () => {
  setAll([ANSWERED, ON_FILE]);
  drop("gone");
  flush();
  expect(threadsOn("README.md", false)).toEqual([ANSWERED, ON_FILE]);
});

test("Given a thread told with no exchanges, when the page takes it, then it refuses, saying the exchanges are left out", () => {
  expect(thrown(() => threadOf({ id: "x", path: "a" }))).toEqual({
    type: Error,
    message:
      "spot: each thread from the server must be of the form that spot's server writes, not left out at exchanges",
  });
});

test("Given a thread with a message the user hasn't seen, when the user sees its messages, then it holds none unseen, and a thread with no message never does", async () => {
  restoreView({ seen: [] });
  // Until Solid flushes, the view reads as a case before left it, which may have seen m1.
  flush();
  const before = hasUnseenMessage(ANSWERED);
  reply("PUT /api/view");
  seeMessages(ANSWERED);
  flush();
  await settle();
  expect([before, hasUnseenMessage(ANSWERED), keptView().seen, hasUnseenMessage(ON_FILE)]).toEqual([
    true,
    false,
    ["m1"],
    false,
  ]);
});

test("Given threads on two files, one answered, when the user sees its messages, then only that file holds an unseen message until then, and none after", async () => {
  restoreView({ seen: [] });
  setAll([
    ANSWERED,
    ON_FILE,
    { ...OTHER, path: "dev/a.md", exchanges: [{ id: "o1", comment: "?", state: "waiting" }] },
  ]);
  flush();
  const before = [...pathsWithUnseenMessage(false)];
  reply("PUT /api/view");
  seeMessages(ANSWERED);
  flush();
  await settle();
  expect([before, [...pathsWithUnseenMessage(false)]]).toEqual([["README.md"], []]);
});

test("Given an answered question on no file and an answered thread on a file, when the page marks the files with unseen messages, then it marks the file alone", () => {
  restoreView({ seen: [] });
  setAll([
    ANSWERED,
    {
      id: "q1",
      exchanges: [
        { id: "q1", comment: "Where?", state: "done", messages: [{ id: "m3", text: "Here." }] },
      ],
    },
  ]);
  flush();
  expect([...pathsWithUnseenMessage(false)]).toEqual(["README.md"]);
});

test("Given a comment on lines, when the page sends it, then it resolves with the comment's id once the server holds it, and taken once the session takes it", async () => {
  open();
  asked.length = 0;
  reply("POST /api/commands, a comment");
  const sent = await comment("README.md", { start: 1, end: 2 }, "Why?", false);
  settleResult(commandIdAt(0), { submitted: true });
  expect([sent.id, await sent.taken, asked[0]?.body]).toEqual([
    commandIdAt(0),
    undefined,
    '{"command":"comment","params":{"path":"README.md","start":1,"end":2,"comment":"Why?"}}',
  ]);
});

test("Given a comment on removed lines of the pull request's diff, when the page sends it, then it names the file, the diff, the lines, and their side", async () => {
  open();
  asked.length = 0;
  reply("POST /api/commands, a comment");
  await comment("README.md", { start: 3, end: 4, side: "old" }, "Why?", true);
  expect(asked[0]?.body).toBe(
    '{"command":"comment","params":{"path":"README.md","diff":true,"start":3,"end":4,"side":"old","comment":"Why?"}}',
  );
});

test("Given a comment on lines with selected text, when the page sends it, then it names the file, the lines, and the text", async () => {
  open();
  asked.length = 0;
  reply("POST /api/commands, a comment");
  await comment("README.md", { start: 3, end: 4, text: "the words" }, "Why?", false);
  expect(asked[0]?.body).toBe(
    '{"command":"comment","params":{"path":"README.md","start":3,"end":4,"text":"the words","comment":"Why?"}}',
  );
});

test("Given a comment on the whole file, when the page sends it, then it names the file alone", async () => {
  open();
  asked.length = 0;
  reply("POST /api/commands, a comment");
  await comment("README.md", undefined, "Title?", false);
  expect(asked[0]?.body).toBe(
    '{"command":"comment","params":{"path":"README.md","comment":"Title?"}}',
  );
});

test("Given a question on no file, when the page sends it, then it names no file and no lines", async () => {
  open();
  asked.length = 0;
  reply("POST /api/commands, a comment");
  await comment(undefined, undefined, "Where to start?", false);
  expect(asked[0]?.body).toBe('{"command":"comment","params":{"comment":"Where to start?"}}');
});

test("Given a comment the session doesn't take, when its result comes, then taken fails with spot's message", async () => {
  open();
  reply("POST /api/commands, a comment");
  const sent = await comment("README.md", undefined, "Title?", false);
  settleResult(commandIdAt(0), {
    error: "spot: Claude Code didn't take the comment: the session was stopped",
  });
  expect(await rejected(sent.taken)).toEqual({
    type: Error,
    message: "spot: Claude Code didn't take the comment: the session was stopped",
  });
});

test("Given a reply the server refuses, when the page sends it, then it fails before any id", async () => {
  open();
  reply("POST /api/commands, refused");
  expect(await rejected(replyIn("t1", "And?"))).toEqual({
    type: Error,
    message: "spot: the server returned 400: spot: a command must be JSON",
  });
});

test("Given a thread, when the page replies in it, then it sends the reply by the thread's id", async () => {
  open();
  asked.length = 0;
  reply("POST /api/commands, a comment");
  await replyIn("t1", "And?");
  expect(asked[0]?.body).toBe('{"command":"reply","params":{"thread":"t1","comment":"And?"}}');
});

test("Given a comment whose work failed, when the page sends it again, then it names the comment, and resolves with the comment's id once the server holds it", async () => {
  open();
  asked.length = 0;
  reply("POST /api/commands, a comment");
  const sent = await sendAgain("t1");
  expect([sent.id, asked[0]?.body]).toEqual([
    "t1",
    '{"command":"again","params":{"exchange":"t1"}}',
  ]);
});

test("Given a thread, when the page resolves it, then it deletes the thread on the server", async () => {
  reply("DELETE /api/threads/id");
  await resolve("t1");
  expect(asked.map((each) => [each.method, each.path])).toEqual([["DELETE", "/api/threads/t1"]]);
});

test("Given threads of a file, when the page resolves all, then it deletes each", async () => {
  reply("DELETE /api/threads/id", "DELETE /api/threads/id");
  await resolveAll(["t1", "t2"]);
  expect(asked.map((each) => each.path)).toEqual(["/api/threads/t1", "/api/threads/t2"]);
});

test("Given one of three threads the server can't delete, when the page resolves all, then it fails, saying how many stay and why", async () => {
  reply("DELETE /api/threads/id", "DELETE /api/threads/id, none", "DELETE /api/threads/id");
  expect(await rejected(resolveAll(["t1", "t9", "t2"]))).toEqual({
    type: Error,
    message:
      "spot: couldn't delete 1 of 3 threads: spot: the server returned 404: spot: no such thread on the page",
  });
});

test("Given an open permission request, when the page denies it, then it posts the decision for the comment's request on the server", async () => {
  reply("POST /api/permissions");
  await permit("c1", "p1", "deny");
  expect(asked.map((each) => [each.method, each.path, each.body])).toEqual([
    ["POST", "/api/permissions", '{"id":"c1","request":"p1","decision":"deny"}'],
  ]);
});

test("Given a thread whose work is being done, when the page stops it, then it posts the stop at the thread's address on the server", async () => {
  reply("POST /api/threads/id/stop");
  await stop("t1");
  expect(asked.map((each) => [each.method, each.path])).toEqual([["POST", "/api/threads/t1/stop"]]);
});

test("Given a thread whose seen first word is followed by its worker's result, when the page reads it, then it holds a message unseen", () => {
  restoreView({ seen: ["m1"] });
  flush();
  const resulted = toldMore(ANSWERED, "m9", "Changed it.");
  expect([hasUnseenMessage(ANSWERED), hasUnseenMessage(resulted)]).toEqual([false, true]);
});

const states = (...each: State[]): Thread => ({
  id: "s1",
  path: "README.md",
  exchanges: each.map((state, at) => ({ id: `e${at}`, comment: "?", state })),
});

test("Given a thread whose comment is done and whose reply is being done while another waits, when the page reads where it stands, then it is doing", () => {
  expect(stateOfThread(states("done", "waiting", "doing"))).toBe("doing");
});

test("Given a thread whose comment is done and whose reply waits, when the page reads where it stands, then it is waiting", () => {
  expect(stateOfThread(states("done", "waiting"))).toBe("waiting");
});

test("Given a thread whose comment and reply are done, when the page reads where it stands, then it is done", () => {
  expect(stateOfThread(states("done", "done"))).toBe("done");
});
