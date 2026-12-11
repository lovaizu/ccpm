import { asked, dataOf, idOf, reply, settle } from "../browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { open, settle as settleResult } from "../../../../src/state/commands";
import {
  choose,
  permit,
  comment,
  countsByPath,
  drop,
  hasUnseenAnswer,
  pathsWithUnseenAnswer,
  put,
  reply as replyIn,
  resolve,
  resolveAll,
  seeAnswers,
  sendAgain,
  setAll,
  standingOf,
  stop,
  threadsOn,
  type Thread,
} from "../../../../src/state/feedback";
import { keptView, restoreView } from "../../../../src/state/view";
import { rejected, thrown } from "../../thrown";

// The threads of the recorded stream: one on README.md, answered.
const [READY] = dataOf("GET /api/events, with work kept, then 10 seconds with nothing told");
const ANSWERED: Thread = {
  id: "t1",
  path: "README.md",
  lines: { start: 1, end: 1 },
  exchanges: [
    { id: "t1", comment: "Why?", answer: "Because." },
    { id: "r1", comment: "And?", progress: "running" },
  ],
};
const ON_FILE: Thread = {
  id: "t2",
  path: "README.md",
  exchanges: [{ id: "t2", comment: "Title?" }],
};
const OTHER: Thread = READY.threads[0];
const OTHER_PATH = OTHER.path as string;
const QUESTION: Thread = { id: "q1", exchanges: [{ id: "q1", comment: "Where to start?" }] };
const COMMENT = idOf("POST /api/commands, a comment");
// A thread on a removed line of README.md's diff, answered and not yet seen.
const ON_DIFF: Thread = {
  id: "d1",
  path: "README.md",
  diff: true,
  lines: { start: 3, end: 3, side: "old" },
  exchanges: [{ id: "d1", comment: "Why gone?", answer: "It was stale." }],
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

test("Given an answer not yet seen on a diff and none on the files, when the page lists the files with a new answer on the diff, then it lists the diff's file", () => {
  restoreView({ seen: ["t1"] });
  setAll([ANSWERED, ON_DIFF]);
  flush();
  expect([[...pathsWithUnseenAnswer(true)], [...pathsWithUnseenAnswer(false)]]).toEqual([
    ["README.md"],
    [],
  ]);
});

test("Given the threads the server tells as the stream stands, when the page takes them, then each file's threads and counts show, and answers seen of threads gone are forgotten", async () => {
  restoreView({ seen: ["t1", "gone"] });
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
    ["t1"],
  ]);
});

test("Given an answer seen whose work runs again, when the server tells the list, then the page forgets that the user saw it", async () => {
  restoreView({ seen: ["t1"] });
  reply("PUT /api/view");
  setAll([{ ...ANSWERED, exchanges: [{ id: "t1", comment: "Why?", progress: "running" }] }]);
  flush();
  await settle();
  expect(keptView().seen).toEqual([]);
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

test("Given no list, when the page takes it as the threads, then it refuses, saying the server sent no list", () => {
  expect(thrown(() => setAll({}))).toEqual({
    type: Error,
    message: "spot: the server sent no thread list",
  });
});

test("Given a list holding what isn't a thread, when the page takes it, then it refuses, saying it can't read a thread", () => {
  expect(thrown(() => setAll([{ id: "" }]))).toEqual({
    type: Error,
    message: "spot: the server sent a thread that the page can't read",
  });
});

test("Given a thread told opened, then changed, then resolved, when the page takes each, then it shows, changes, and leaves", () => {
  setAll([]);
  put(ON_FILE);
  flush();
  const opened = threadsOn("README.md", false);
  put({ ...ON_FILE, exchanges: [...ON_FILE.exchanges, { id: "r2", comment: "More" }] });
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

// The page with the answer of ON_DIFF seen, as the server tells its thread with `exchanges` now.
async function toldAfterSeen(exchanges: Thread["exchanges"]): Promise<void> {
  restoreView({ seen: ["d1"] });
  setAll([ON_DIFF]);
  flush();
  reply("PUT /api/view");
  put({ ...ON_DIFF, exchanges });
  flush();
  await settle();
}

test("Given an answer seen, when the server tells its thread with its work running again, its answer as its handoff, then the page forgets that the user saw it, and the answer to come shows as new", async () => {
  await toldAfterSeen([
    { id: "d1", comment: "Why gone?", progress: "running", handoff: "It was stale." },
  ]);
  const seen = keptView().seen;
  put({
    ...ON_DIFF,
    exchanges: [{ id: "d1", comment: "Why gone?", handoff: "It was stale.", answer: "Removed." }],
  });
  flush();
  expect([seen, hasUnseenAnswer(threadsOn("README.md", true)[0] as Thread)]).toEqual([[], true]);
});

test("Given an answer seen, when the server tells its thread with another answer after it, then the new answer shows as new", async () => {
  await toldAfterSeen([
    { id: "d1", comment: "Why gone?", said: [{ text: "It was stale." }], answer: "Removed." },
  ]);
  expect([keptView().seen, hasUnseenAnswer(threadsOn("README.md", true)[0] as Thread)]).toEqual([
    [],
    true,
  ]);
});

test("Given an answer seen, when the server tells its thread with the same answer, then it stays seen", () => {
  restoreView({ seen: ["d1"] });
  setAll([ON_DIFF]);
  flush();
  put(ON_DIFF);
  flush();
  expect(hasUnseenAnswer(threadsOn("README.md", true)[0] as Thread)).toBe(false);
});

test("Given what isn't a thread told, when the page takes it, then it refuses, saying it can't read a thread", () => {
  expect(thrown(() => put({ id: "x", path: "a" }))).toEqual({
    type: Error,
    message: "spot: the server sent a thread that the page can't read",
  });
});

test("Given a thread with an answer the user hasn't seen, when the user sees its answers, then it holds none unseen, and a thread with no answer never does", async () => {
  restoreView({ seen: [] });
  // Until Solid flushes, the view reads as a case before left it, which may have seen t1.
  flush();
  const before = hasUnseenAnswer(ANSWERED);
  reply("PUT /api/view");
  seeAnswers(ANSWERED);
  flush();
  await settle();
  expect([before, hasUnseenAnswer(ANSWERED), keptView().seen, hasUnseenAnswer(ON_FILE)]).toEqual([
    true,
    false,
    ["t1"],
    false,
  ]);
});

test("Given threads on two files, one answered, when the user sees its answers, then only that file holds an unseen answer until then, and none after", async () => {
  restoreView({ seen: [] });
  setAll([
    ANSWERED,
    ON_FILE,
    { ...OTHER, path: "dev/a.md", exchanges: [{ id: "o1", comment: "?" }] },
  ]);
  flush();
  const before = [...pathsWithUnseenAnswer(false)];
  reply("PUT /api/view");
  seeAnswers(ANSWERED);
  flush();
  await settle();
  expect([before, [...pathsWithUnseenAnswer(false)]]).toEqual([["README.md"], []]);
});

test("Given an answered question on no file and an answered thread on a file, when the page marks the files with unseen answers, then it marks the file alone", () => {
  restoreView({ seen: [] });
  setAll([ANSWERED, { id: "q1", exchanges: [{ id: "q1", comment: "Where?", answer: "Here." }] }]);
  flush();
  expect([...pathsWithUnseenAnswer(false)]).toEqual(["README.md"]);
});

test("Given a comment on lines, when the page sends it, then it resolves with the comment's id once the server holds it, and taken once the session takes it", async () => {
  open();
  asked.length = 0;
  reply("POST /api/commands, a comment");
  const sent = await comment("README.md", { start: 1, end: 2 }, "Why?", false);
  settleResult(COMMENT, { submitted: true });
  expect([sent.id, await sent.taken, asked[0]?.body]).toEqual([
    COMMENT,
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
  settleResult(COMMENT, {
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

test("Given a comment whose work failed, when the page sends it again, then it names the comment, and resolves with the id that the server gave once the server holds it", async () => {
  open();
  asked.length = 0;
  reply("POST /api/commands, a comment");
  const sent = await sendAgain("t1");
  expect([sent.id, asked[0]?.body]).toEqual([
    COMMENT,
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

test("Given an open card, when the page answers it, then it posts the answers for the comment on the server", async () => {
  reply("POST /api/choices");
  await choose("c1", { "Which color do you prefer?": "Blue" });
  expect(asked.map((each) => [each.method, each.path, each.body])).toEqual([
    ["POST", "/api/choices", '{"id":"c1","answers":{"Which color do you prefer?":"Blue"}}'],
  ]);
});

test("Given a thread whose work runs, when the page stops it, then it posts the stop at the thread's address on the server", async () => {
  reply("POST /api/threads/id/stop");
  await stop("t1");
  expect(asked.map((each) => [each.method, each.path])).toEqual([["POST", "/api/threads/t1/stop"]]);
});

function threadWith(...progress: Array<Thread["exchanges"][number]["progress"]>): Thread {
  return {
    id: "t1",
    path: "README.md",
    exchanges: progress.map((each, at) => ({
      id: `e${at}`,
      comment: "Why?",
      ...(each === undefined ? { answer: "Because." } : { progress: each }),
    })),
  };
}

test("Given a thread whose comment is answered and whose reply runs, when its row reads where it stands, then it is working", () => {
  expect(standingOf(threadWith(undefined, "running"))).toBe("working");
});

test("Given a thread whose comment waits its turn and whose reply runs, when its row reads where it stands, then it is working", () => {
  expect(standingOf(threadWith("deferred", "running"))).toBe("working");
});

test("Given a thread whose comment Claude Code put after other work, when its row reads where it stands, then it is waiting", () => {
  expect(standingOf(threadWith("deferred"))).toBe("waiting");
});

test("Given a thread whose reply the mod holds while Claude Code is busy, when its row reads where it stands, then it is waiting", () => {
  expect(standingOf(threadWith(undefined, "waiting"))).toBe("waiting");
});

test("Given a thread whose comment the server holds, when its row reads where it stands, then it is waiting", () => {
  expect(standingOf(threadWith("taken"))).toBe("waiting");
});

test("Given a thread whose every comment and reply is answered, when its row reads where it stands, then it stands nowhere", () => {
  expect(standingOf(threadWith(undefined, undefined))).toBeUndefined();
});
