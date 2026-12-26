import { expect, test } from "bun:test";
import type { ThreadCommand } from "../../../../../../plugins/spot/contract/commands";
import { WrongMessage } from "../../../../../../plugins/spot/contract/message";
import type { Thread } from "../../../../../../plugins/spot/contract/thread";
import { Refusal } from "../../../../../../plugins/spot/server/domain/refusal";
import { Threads } from "../../../../../../plugins/spot/server/domain/threads";
import type { KeptWork } from "../../../../../../plugins/spot/server/infra/storage";
import { aString } from "../../matchers";
import { thrown } from "../../thrown";

type Told = [event: string, data: unknown];

function threadsOf(
  kept: Thread[] = [],
  working: string[] = [],
): { threads: Threads; told: Told[]; works: KeptWork[] } {
  const told: Told[] = [];
  const works: KeptWork[] = [];
  const threads = new Threads({
    work: { threads: kept, view: { seen: [] } },
    working,
    keep: (work) => works.push(structuredClone(work)),
    tell: (event, data) => told.push([event, JSON.parse(JSON.stringify(data))]),
  });
  return { threads, told, works };
}

const CELL = { column: 2, header: "Role", text: "Owner" };

const COLOR = {
  question: "Which color do you prefer?",
  header: "Color",
  options: [
    { label: "Red", description: "A warm, bold color." },
    { label: "Blue", description: "A cool, calm color." },
  ],
  multiSelect: false,
  recommended: "Red",
};

const SAID = { id: "m1", text: "Because." };

const LEFT = "spot's server stopped before the work ended.";

test("Given threads that the last run left with a comment waiting, one being done, one done, and one failed, when the server starts with them, then each that hadn't ended is done and failed, as the server stopped, and the others stay", () => {
  const done = { id: "r1", comment: "And?", state: "done" as const, messages: [SAID] };
  const failed = { id: "r2", comment: "Or?", state: "done" as const, failed: "spot: it failed." };
  const { threads } = threadsOf([
    {
      id: "t1",
      path: "a.md",
      exchanges: [{ id: "t1", comment: "Why?", state: "doing", messages: [SAID] }, done, failed],
    },
    { id: "t2", path: "b.md", exchanges: [{ id: "t2", comment: "How?", state: "waiting" }] },
  ]);
  expect(threads.shown()).toEqual([
    {
      id: "t1",
      path: "a.md",
      exchanges: [
        { id: "t1", comment: "Why?", state: "done", messages: [SAID], failed: LEFT },
        done,
        failed,
      ],
    },
    {
      id: "t2",
      path: "b.md",
      exchanges: [{ id: "t2", comment: "How?", state: "done", failed: LEFT }],
    },
  ]);
});

test("Given threads that the last run left with two comments being done, when the server starts told that the mod still runs one, then that one stays as it stood, and the other is done and failed", () => {
  const { threads } = threadsOf(
    [
      { id: "t1", path: "a.md", exchanges: [{ id: "t1", comment: "Why?", state: "doing" }] },
      { id: "t2", path: "b.md", exchanges: [{ id: "t2", comment: "How?", state: "doing" }] },
    ],
    ["t1"],
  );
  expect(threads.shown()).toEqual([
    { id: "t1", path: "a.md", exchanges: [{ id: "t1", comment: "Why?", state: "doing" }] },
    {
      id: "t2",
      path: "b.md",
      exchanges: [{ id: "t2", comment: "How?", state: "done", failed: LEFT }],
    },
  ]);
});

test("Given a comment on lines, when the server takes it, then it opens a thread waiting, tells it, and gives the mod the place and the comment", () => {
  const { threads, told } = threadsOf();
  const asked = threads.take({
    id: "c1",
    command: "comment",
    params: { path: "a.md", start: 2, end: 3, comment: "Why?" },
  });
  const opened = {
    id: "c1",
    path: "a.md",
    lines: { start: 2, end: 3 },
    exchanges: [{ id: "c1", comment: "Why?", state: "waiting" }],
  };
  expect<unknown>([asked, told, threads.shown()]).toEqual([
    { id: "c1", command: "comment", params: { path: "a.md", start: 2, end: 3, comment: "Why?" } },
    [["thread", opened]],
    [opened],
  ]);
});

test("Given a comment on the whole file, when the server takes it, then the thread has no lines and the mod gets the path alone", () => {
  const { threads, told } = threadsOf();
  const asked = threads.take({
    id: "c1",
    command: "comment",
    params: { path: "a.md", comment: "Hi" },
  });
  expect([asked, told]).toEqual([
    { id: "c1", command: "comment", params: { path: "a.md", comment: "Hi" } },
    [
      [
        "thread",
        { id: "c1", path: "a.md", exchanges: [{ id: "c1", comment: "Hi", state: "waiting" }] },
      ],
    ],
  ]);
});

test("Given a comment on a cell, when the server takes it, then the mod gets the line and the cell", () => {
  const { threads } = threadsOf();
  expect(
    threads.take({
      id: "c1",
      command: "comment",
      params: { path: "a.md", start: 4, end: 4, cell: CELL, comment: "Who?" },
    }),
  ).toEqual({
    id: "c1",
    command: "comment",
    params: { path: "a.md", start: 4, end: 4, cell: CELL, comment: "Who?" },
  });
});

test("Given a comment on a part of a JSON file, when the server takes it, then the mod gets the lines and the path", () => {
  const { threads } = threadsOf();
  expect(
    threads.take({
      id: "c1",
      command: "comment",
      params: { path: "a.json", start: 5, end: 9, jsonPath: "values[2]", comment: "Why?" },
    }),
  ).toEqual({
    id: "c1",
    command: "comment",
    params: { path: "a.json", start: 5, end: 9, jsonPath: "values[2]", comment: "Why?" },
  });
});

test("Given a comment on lines with selected text, when the server takes it, then the thread's lines hold the text and the mod gets it", () => {
  const { threads } = threadsOf();
  const asked = threads.take({
    id: "c1",
    command: "comment",
    params: { path: "a.md", start: 3, end: 4, text: "the words", comment: "Why?" },
  });
  expect<unknown>([asked, threads.shown()]).toEqual([
    {
      id: "c1",
      command: "comment",
      params: { path: "a.md", start: 3, end: 4, text: "the words", comment: "Why?" },
    },
    [
      {
        id: "c1",
        path: "a.md",
        lines: { start: 3, end: 4, text: "the words" },
        exchanges: [{ id: "c1", comment: "Why?", state: "waiting" }],
      },
    ],
  ]);
});

test("Given a comment on removed lines of the pull request's diff, when the server takes it, then the thread is on those lines of the old side of the diff and the mod gets the diff and the side", () => {
  const { threads } = threadsOf();
  const asked = threads.take({
    id: "c1",
    command: "comment",
    params: { path: "a.ts", diff: true, start: 3, end: 4, side: "old", comment: "Why?" },
  });
  expect<unknown>([asked, threads.shown()]).toEqual([
    {
      id: "c1",
      command: "comment",
      params: { path: "a.ts", diff: true, start: 3, end: 4, side: "old", comment: "Why?" },
    },
    [
      {
        id: "c1",
        path: "a.ts",
        diff: true,
        lines: { start: 3, end: 4, side: "old" },
        exchanges: [{ id: "c1", comment: "Why?", state: "waiting" }],
      },
    ],
  ]);
});

test("Given a comment on a whole file of the pull request's diff, when the server takes it, then the thread is on the diff with no lines and the mod gets the path and the diff", () => {
  const { threads } = threadsOf();
  const asked = threads.take({
    id: "c1",
    command: "comment",
    params: { path: "a.ts", diff: true, comment: "Split it." },
  });
  expect<unknown>([asked, threads.shown()]).toEqual([
    { id: "c1", command: "comment", params: { path: "a.ts", diff: true, comment: "Split it." } },
    [
      {
        id: "c1",
        path: "a.ts",
        diff: true,
        exchanges: [{ id: "c1", comment: "Split it.", state: "waiting" }],
      },
    ],
  ]);
});

test("Given a thread on an added line of the pull request's diff, when the server takes a reply to it, then the mod gets the diff and the side with the reply", () => {
  const { threads } = threadsOf([
    {
      id: "t1",
      path: "a.ts",
      diff: true,
      lines: { start: 7, end: 7, side: "new" },
      exchanges: [{ id: "t1", comment: "Why?", state: "done", messages: [SAID] }],
    },
  ]);
  expect(
    threads.take({ id: "r1", command: "reply", params: { thread: "t1", comment: "Ok" } }),
  ).toEqual({
    id: "r1",
    command: "reply",
    params: {
      path: "a.ts",
      diff: true,
      start: 7,
      end: 7,
      side: "new",
      thread: "t1",
      comment: "Ok",
    },
  });
});

test("Given a question on no file, when the server takes it, then it opens a thread with no path and no lines, tells it, and the mod gets the question alone", () => {
  const { threads, told } = threadsOf();
  const asked = threads.take({
    id: "q1",
    command: "comment",
    params: { comment: "Where to start?" },
  });
  const opened = {
    id: "q1",
    exchanges: [{ id: "q1", comment: "Where to start?", state: "waiting" }],
  };
  expect([asked, told]).toEqual([
    { id: "q1", command: "comment", params: { comment: "Where to start?" } },
    [["thread", opened]],
  ]);
  expect<unknown>(threads.shown()).toEqual([opened]);
});

test("Given an answered question on no file, when the server takes a reply to it, then the mod gets the thread's id and the reply, with no place", () => {
  const { threads } = threadsOf([
    {
      id: "q1",
      exchanges: [
        {
          id: "q1",
          comment: "Where to start?",
          state: "done",
          messages: [{ id: "m1", text: "At README.md." }],
        },
      ],
    },
  ]);
  expect(
    threads.take({ id: "r1", command: "reply", params: { thread: "q1", comment: "And?" } }),
  ).toEqual({
    id: "r1",
    command: "reply",
    params: { thread: "q1", comment: "And?" },
  });
});

test("Given a thread on a cell with a comment answered by words and a card, and a reply stopped, when the server takes a reply to it, then the thread gains the reply after them, waiting, tells it, and the mod gets the thread's place, its id, and the reply", () => {
  const before = [
    {
      id: "t1",
      comment: "Why?",
      state: "done" as const,
      messages: [SAID, { id: "m2", questions: [COLOR] }],
    },
    { id: "r0", comment: "And?", state: "done" as const, stopped: true as const },
  ];
  const { threads, told } = threadsOf([
    { id: "t1", path: "a.md", lines: { start: 4, end: 4, cell: CELL }, exchanges: [...before] },
  ]);
  const asked = threads.take({
    id: "r1",
    command: "reply",
    params: { thread: "t1", comment: "More" },
  });
  const changed = {
    id: "t1",
    path: "a.md",
    lines: { start: 4, end: 4, cell: CELL },
    exchanges: [...before, { id: "r1", comment: "More", state: "waiting" }],
  };
  expect([asked, told]).toEqual([
    {
      id: "r1",
      command: "reply",
      params: {
        path: "a.md",
        start: 4,
        end: 4,
        cell: CELL,
        thread: "t1",
        comment: "More",
      },
    },
    [["thread", changed]],
  ]);
});

test("Given no thread of the id, when the server takes a reply to it, then it refuses, naming the thread", () => {
  const { threads } = threadsOf();
  expect(
    thrown(() =>
      threads.take({ id: "r1", command: "reply", params: { thread: "t9", comment: "x" } }),
    ),
  ).toEqual({
    type: WrongMessage,
    message: 'a reply\'s "thread" must be the id of a thread on the page',
  });
});

function standing(state: Thread["exchanges"][number]["state"]): Thread {
  return { id: "t1", path: "a.md", exchanges: [{ id: "t1", comment: "Why?", state }] };
}

function openedWaiting(): { threads: Threads; told: Told[] } {
  const made = threadsOf();
  made.threads.take({ id: "t1", command: "comment", params: { path: "a.md", comment: "Why?" } });
  made.told.length = 0;
  return made;
}

test("Given a comment waiting, when it advances to doing, then it stands at doing and the thread is told", () => {
  const { threads, told } = openedWaiting();
  threads.advance("t1", "doing");
  expect(told).toEqual([["thread", standing("doing")]]);
});

test("Given a comment doing, when it advances to done, then it stands at done and the thread is told", () => {
  const { threads, told } = openedWaiting();
  threads.advance("t1", "doing");
  told.length = 0;
  threads.advance("t1", "done");
  expect(told).toEqual([["thread", standing("done")]]);
});

test("Given a comment waiting, when word of done comes before word of doing, then it stands at done", () => {
  const { threads } = openedWaiting();
  threads.advance("t1", "done");
  threads.advance("t1", "doing");
  expect(threads.shown()).toEqual([standing("done")]);
});

test("Given a comment doing, when word of waiting comes late, then it stays doing and nothing is told", () => {
  const { threads, told } = openedWaiting();
  threads.advance("t1", "doing");
  told.length = 0;
  threads.advance("t1", "waiting");
  expect([told, threads.shown()]).toEqual([[], [standing("doing")]]);
});

test("Given a comment doing, when word of doing comes again, then nothing more is told", () => {
  const { threads, told } = openedWaiting();
  threads.advance("t1", "doing");
  told.length = 0;
  threads.advance("t1", "doing");
  expect(told).toEqual([]);
});

test("Given no thread holds the id, when it advances, then nothing is told", () => {
  const { threads, told } = openedWaiting();
  threads.advance("x", "doing");
  expect(told).toEqual([]);
});

test("Given a comment doing, when its worker writes its first word, then it holds the word under a new id and the thread is told", () => {
  const { threads, told } = openedWaiting();
  threads.advance("t1", "doing");
  told.length = 0;
  threads.say("t1", { text: "Looking at the lines." });
  const changed = {
    id: "t1",
    path: "a.md",
    exchanges: [
      {
        id: "t1",
        comment: "Why?",
        state: "doing",
        messages: [{ id: aString, text: "Looking at the lines." }],
      },
    ],
  };
  expect<unknown>([told, threads.shown()]).toEqual([[["thread", changed]], [changed]]);
});

test("Given a comment with its worker's first word, when the worker writes its result and then a card, then it holds the three in the order they came, each under an id of its own", () => {
  const { threads } = openedWaiting();
  threads.say("t1", { text: "Looking." });
  threads.say("t1", { text: "Changed it." });
  threads.say("t1", { questions: [COLOR] });
  const messages = threads.shown()[0]?.exchanges[0]?.messages ?? [];
  expect<unknown>([messages, new Set(messages.map((message) => message.id)).size]).toEqual([
    [
      { id: aString, text: "Looking." },
      { id: aString, text: "Changed it." },
      { id: aString, questions: [COLOR] },
    ],
    3,
  ]);
});

test("Given no thread holds the id, when a worker writes, then nothing is told", () => {
  const { threads, told } = openedWaiting();
  threads.say("x", { text: "Looking." });
  expect(told).toEqual([]);
});

test("Given a comment doing, when its work fails, then it stands done with why and the thread is told", () => {
  const { threads, told } = openedWaiting();
  threads.advance("t1", "doing");
  told.length = 0;
  threads.end("t1", { failed: "spot: the worker failed." });
  expect(told).toEqual([
    [
      "thread",
      {
        id: "t1",
        path: "a.md",
        exchanges: [
          { id: "t1", comment: "Why?", state: "done", failed: "spot: the worker failed." },
        ],
      },
    ],
  ]);
});

test("Given a comment waiting, when the user stops it, then it stands done and stopped", () => {
  const { threads } = openedWaiting();
  threads.end("t1", { stopped: true });
  expect(threads.shown()[0]?.exchanges).toEqual([
    { id: "t1", comment: "Why?", state: "done", stopped: true },
  ]);
});

test("Given no thread holds the id, when its work ends, then nothing is told", () => {
  const { threads, told } = openedWaiting();
  threads.end("x", { stopped: true });
  expect(told).toEqual([]);
});

test("Given a thread that a comment opened, when the comment is withdrawn, then the thread leaves the page and the review, and resolved is told", () => {
  const { threads, told } = openedWaiting();
  threads.withdraw("t1", "spot: Claude Code didn't take the comment");
  expect([threads.shown(), threads.review(), told]).toEqual([[], [], [["resolved", { id: "t1" }]]]);
});

test("Given a thread with a reply, when the reply is withdrawn, then the thread keeps its comment alone and is told", () => {
  const { threads, told } = openedWaiting();
  threads.take({ id: "r1", command: "reply", params: { thread: "t1", comment: "And?" } });
  told.length = 0;
  threads.withdraw("r1", "spot: Claude Code didn't take the reply");
  expect(told).toEqual([["thread", standing("waiting")]]);
});

test("Given no thread holds the id, when it is withdrawn, then nothing is told", () => {
  const { threads, told } = openedWaiting();
  threads.withdraw("x", "spot: Claude Code didn't take the comment");
  expect(told).toEqual([]);
});

test("Given a thread, when it is resolved, then it leaves the page, stays in the review marked resolved, resolved is told, and it gives no work to stop and no request to settle", () => {
  const { threads, told } = openedWaiting();
  expect<unknown>([threads.resolve("t1"), threads.shown(), threads.review(), told]).toEqual([
    { working: ["t1"], requests: [] },
    [],
    [{ ...standing("waiting"), resolved: true }],
    [["resolved", { id: "t1" }]],
  ]);
});

test("Given a resolved thread, when a reply to it comes, then it is refused, naming the thread", () => {
  const { threads } = openedWaiting();
  threads.resolve("t1");
  expect(
    thrown(() =>
      threads.take({ id: "r1", command: "reply", params: { thread: "t1", comment: "And?" } }),
    ),
  ).toEqual({
    type: WrongMessage,
    message: 'a reply\'s "thread" must be the id of a thread on the page',
  });
});

test("Given a resolved thread whose work goes on, when its worker writes, then the review keeps the thread as it was resolved and nothing is told", () => {
  const { threads, told } = openedWaiting();
  threads.resolve("t1");
  told.length = 0;
  threads.say("t1", { text: "Done." });
  expect<unknown>([threads.review(), told]).toEqual([
    [{ ...standing("waiting"), resolved: true }],
    [],
  ]);
});

test("Given threads that the last run kept, the first resolved, when the server starts with them, then the page shows the open one and the review holds both in the order they opened", () => {
  const resolved: Thread = {
    id: "t1",
    path: "a.md",
    exchanges: [{ id: "t1", comment: "No commas here.", state: "done" }],
    resolved: true,
  };
  const open: Thread = {
    id: "t2",
    exchanges: [{ id: "t2", comment: "How?", state: "done" }],
  };
  const { threads } = threadsOf([resolved, open]);
  expect([threads.shown(), threads.review()]).toEqual([[open], [resolved, open]]);
});

function doing(): { threads: Threads; told: Told[] } {
  const made = threadsOf();
  made.threads.take({ id: "c1", command: "comment", params: { comment: "Make it." } });
  made.threads.advance("c1", "doing");
  made.told.length = 0;
  return made;
}

const BASH = { request: "p1", tool: "Bash", input: { command: "touch made.txt" } };
const EDIT = { request: "p2", tool: "Edit", input: { file_path: "/work/a.md" } };

test("Given threads that the last run left with a permission request still open and one denied, when the server starts with them, then the open one ends with no decision and the denied one stays", () => {
  const denied = { ...EDIT, after: 0, decision: "deny" as const, ended: true as const };
  const { threads } = threadsOf([
    {
      id: "c1",
      exchanges: [
        {
          id: "c1",
          comment: "Make it.",
          state: "done",
          permissions: [denied, { ...BASH, after: 0 }],
        },
      ],
    },
  ]);
  expect(threads.shown()[0]?.exchanges[0]?.permissions).toEqual([
    denied,
    { ...BASH, after: 0, ended: true },
  ]);
});

test("Given a comment doing, when its worker makes a permission request, then it holds an open card of it after none of its messages, the thread is told, and it gives true", () => {
  const { threads, told } = doing();
  const opened = threads.requestPermission("c1", BASH);
  const thread = {
    id: "c1",
    exchanges: [
      { id: "c1", comment: "Make it.", state: "doing", permissions: [{ ...BASH, after: 0 }] },
    ],
  };
  expect<unknown>([opened, told, threads.shown()]).toEqual([true, [["thread", thread]], [thread]]);
});

test("Given a comment whose worker wrote a first word, when its worker makes a permission request, then its card comes after that one message", () => {
  const { threads } = doing();
  threads.say("c1", { text: "Looking at it." });
  threads.requestPermission("c1", BASH);
  expect(threads.shown()[0]?.exchanges[0]?.permissions).toEqual([{ ...BASH, after: 1 }]);
});

test("Given a comment with an open permission request, when its worker makes another, then both are open, the new one after", () => {
  const { threads } = doing();
  threads.requestPermission("c1", BASH);
  threads.requestPermission("c1", EDIT);
  expect(threads.shown()[0]?.exchanges[0]?.permissions).toEqual([
    { ...BASH, after: 0 },
    { ...EDIT, after: 0 },
  ]);
});

test("Given no thread holds the id, when a permission request comes, then nothing is told and it gives false", () => {
  const { threads, told } = threadsOf();
  expect([threads.requestPermission("c1", BASH), told]).toEqual([false, []]);
});

test("Given an open permission request, when the page allows it, then the card ends with allow, the thread is told", () => {
  const { threads, told } = doing();
  threads.requestPermission("c1", BASH);
  told.length = 0;
  threads.endPermission("c1", "p1", "allow");
  const permissions = [{ ...BASH, after: 0, decision: "allow", ended: true }];
  expect(told).toEqual([
    [
      "thread",
      { id: "c1", exchanges: [{ id: "c1", comment: "Make it.", state: "doing", permissions }] },
    ],
  ]);
});

test("Given an open permission request, when it is settled elsewhere, then the card ends with no decision", () => {
  const { threads } = doing();
  threads.requestPermission("c1", BASH);
  threads.endPermission("c1", "p1", undefined);
  expect(threads.shown()[0]?.exchanges[0]?.permissions).toEqual([
    { ...BASH, after: 0, ended: true },
  ]);
});

test("Given two open permission requests, when the page denies the second, then only the second ends", () => {
  const { threads } = doing();
  threads.requestPermission("c1", BASH);
  threads.requestPermission("c1", EDIT);
  threads.endPermission("c1", "p2", "deny");
  expect(threads.shown()[0]?.exchanges[0]?.permissions).toEqual([
    { ...BASH, after: 0 },
    { ...EDIT, after: 0, decision: "deny", ended: true },
  ]);
});

const ON_LINE_2 = { id: "t1", path: "a.md", lines: { start: 2, end: 2 } };
const DONE = { id: "t1", comment: "Why?", state: "done" as const, messages: [SAID] };

function replyEnded(ending: Record<string, unknown>): { threads: Threads; told: Told[] } {
  const reply = {
    id: "r1",
    comment: "Change it.",
    state: "done" as const,
    messages: [{ id: "m2", text: "Changing it." }],
    ...ending,
  };
  return threadsOf([{ ...ON_LINE_2, exchanges: [DONE, reply] }]);
}

test("Given a reply whose work failed, when the page sends it again, then it stands waiting with none of what its work wrote, the thread is told, and the mod gets the reply under its own id with its thread's id", () => {
  const { threads, told } = replyEnded({ failed: "spot: it failed." });
  const held = threads.take(sendingAgain("r1"));
  const again = {
    ...ON_LINE_2,
    exchanges: [DONE, { id: "r1", comment: "Change it.", state: "waiting" }],
  };
  expect([held, told]).toEqual([
    {
      id: "r1",
      command: "reply",
      params: {
        path: "a.md",
        start: 2,
        end: 2,
        thread: "t1",
        comment: "Change it.",
      },
    },
    [["thread", again]],
  ]);
});

test("Given a comment that opened its thread, stopped, when the page sends it again, then the mod gets the comment under its own id, with its place", () => {
  const { threads } = threadsOf([
    {
      id: "t1",
      path: "a.md",
      exchanges: [{ id: "t1", comment: "Why?", state: "done", stopped: true }],
    },
  ]);
  expect(threads.take(sendingAgain("t1"))).toEqual({
    id: "t1",
    command: "comment",
    params: { path: "a.md", comment: "Why?" },
  });
});

function sendingAgain(exchange: string): ThreadCommand {
  return { id: "ignored", command: "again", params: { exchange } };
}

const NOT_AGAIN =
  'a command to send again must name by its "exchange" the id of a comment or reply on the page whose work failed or was stopped';

test("Given a reply done with no failure, when the page sends it again, then it refuses, naming what it sends again, and tells nothing", () => {
  const { threads, told } = replyEnded({});
  expect([thrown(() => threads.take(sendingAgain("r1"))), told]).toEqual([
    { type: WrongMessage, message: NOT_AGAIN },
    [],
  ]);
});

test("Given no comment or reply of the id, when the page sends it again, then it refuses, naming what it sends again", () => {
  const { threads } = replyEnded({ failed: "spot: it failed." });
  expect(thrown(() => threads.take(sendingAgain("x")))).toEqual({
    type: WrongMessage,
    message: NOT_AGAIN,
  });
});

test("Given a reply sent again, when the session doesn't take it, then it stays in its thread, done and failed with why", () => {
  const { threads } = replyEnded({ failed: "spot: it failed." });
  threads.take(sendingAgain("r1"));
  threads.withdraw("r1", "spot: Claude Code didn't take the reply");
  expect(threads.shown()[0]?.exchanges[1]).toEqual({
    id: "r1",
    comment: "Change it.",
    state: "done",
    failed: "spot: Claude Code didn't take the reply",
  });
});

test("Given a reply sent again whose work then ended, when the same id is withdrawn, then it leaves the thread, as it is sent again no longer", () => {
  const { threads } = replyEnded({ failed: "spot: it failed." });
  threads.take(sendingAgain("r1"));
  threads.end("r1", { stopped: true });
  threads.withdraw("r1", "spot: Claude Code didn't take the reply");
  expect(threads.shown()[0]?.exchanges.map((exchange) => exchange.id)).toEqual(["t1"]);
});

test("Given a thread whose comment is done, one reply doing, and one waiting, when its work is asked for, then it gives the two replies' ids, oldest first", () => {
  const { threads } = openedWaiting();
  threads.advance("t1", "done");
  threads.take({ id: "r1", command: "reply", params: { thread: "t1", comment: "And?" } });
  threads.advance("r1", "doing");
  threads.take({ id: "r2", command: "reply", params: { thread: "t1", comment: "Or?" } });
  expect(threads.working("t1")).toEqual(["r1", "r2"]);
});

test("Given a thread whose comment is done, when its work is asked for, then it gives none", () => {
  const { threads } = openedWaiting();
  threads.advance("t1", "done");
  expect(threads.working("t1")).toEqual([]);
});

function thrownBy(call: () => unknown): { why: string; message: string } | undefined {
  try {
    call();
  } catch (error) {
    if (error instanceof Refusal) return { why: error.why, message: error.message };
    throw error;
  }
  return undefined;
}

// A review whose writes fail once it holds a comment being done with an open card.
function unkeepable() {
  const told: Told[] = [];
  let isFull = false;
  const threads = new Threads({
    work: { threads: [], view: { seen: [] } },
    working: [],
    keep: () => {
      if (isFull) throw new Error("ENOSPC: no space left on device");
    },
    tell: (event, data) => told.push([event, JSON.parse(JSON.stringify(data))]),
  });
  threads.take({ id: "c1", command: "comment", params: { comment: "Make it." } });
  threads.requestPermission("c1", BASH);
  told.length = 0;
  isFull = true;
  return { threads, told, before: structuredClone([threads.review(), threads.view()]) };
}

test.each<[string, (threads: Threads) => unknown]>([
  ["a comment", (t) => t.take({ id: "c2", command: "comment", params: { comment: "And?" } })],
  [
    "a reply",
    (t) => t.take({ id: "r1", command: "reply", params: { thread: "c1", comment: "And?" } }),
  ],
  ["a message", (t) => t.say("c1", { text: "Looking." })],
  ["an end", (t) => t.end("c1", { stopped: true })],
  ["a view", (t) => t.keepView({ seen: ["m1"] })],
  ["a permission's answer", (t) => t.endPermission("c1", "p1", "allow")],
  ["a resolve", (t) => t.resolve("c1")],
])(
  "Given a review that can't be written, when %s comes, then it is refused as unkept, nothing is told, and the review and the view stay",
  (_what, call) => {
    const { threads, told, before } = unkeepable();
    expect([thrownBy(() => call(threads)), told, [threads.review(), threads.view()]]).toEqual([
      {
        why: "unkept",
        message: "the change can't be kept: Error: ENOSPC: no space left on device",
      },
      [],
      before,
    ]);
  },
);

test("Given a thread with a running work and two open cards, when it's resolved, then one change is kept with both cards ended in it, and it gives the work and both requests", () => {
  const { threads, works } = doing2();
  const given = threads.resolve("c1");
  expect([works.length, works[0]?.threads[0]?.exchanges[0]?.permissions, given]).toEqual([
    1,
    [
      { ...BASH, after: 0, ended: true },
      { ...EDIT, after: 0, ended: true },
    ],
    { working: ["c1"], requests: ["p1", "p2"] },
  ]);
});

function doing2() {
  const made = threadsOf();
  made.threads.take({ id: "c1", command: "comment", params: { comment: "Make it." } });
  made.threads.requestPermission("c1", BASH);
  made.threads.requestPermission("c1", EDIT);
  made.works.length = 0;
  return made;
}

// A thread resolved while its work ran with a card open, and a thread no one holds.
function gone() {
  const made = doing2();
  made.threads.resolve("c1");
  made.works.length = 0;
  made.told.length = 0;
  return made;
}

test.each<[string, (threads: Threads) => unknown]>([
  ["a state", (t) => t.advance("c1", "done")],
  ["a message", (t) => t.say("c1", { text: "Done." })],
  ["an ending", (t) => t.end("c1", { stopped: true })],
  ["a permission request", (t) => t.requestPermission("c1", BASH)],
  ["the mod's end of a request", (t) => t.endPermission("c1", "p1")],
  ["the mod's refusal of a comment", (t) => t.withdraw("c1", "no")],
  ["a message for an id that no thread holds", (t) => t.say("x", { text: "Done." })],
])(
  "Given a thread resolved while its work ran, when %s comes, then nothing is kept or told",
  (_what, call) => {
    const { threads, told, works } = gone();
    call(threads);
    expect([works, told]).toEqual([[], []]);
  },
);

test.each(["c1", "x"])(
  "Given the thread %s that's resolved or was never there, when the page stops or resolves it, then both are refused as missing",
  (id) => {
    const { threads, works } = gone();
    const missing = { why: "missing", message: "no such thread on the page" };
    expect([
      thrownBy(() => threads.working(id)),
      thrownBy(() => threads.resolve(id)),
      works,
    ]).toEqual([missing, missing, []]);
  },
);

test.each(["c1", "x"])(
  "Given the card of %s that has ended or was never there, when the page decides on it, then it is refused as ended",
  (id) => {
    const { threads, works } = gone();
    expect([thrownBy(() => threads.endPermission(id, "p1", "allow")), works]).toEqual([
      { why: "ended", message: "the permission request has ended" },
      [],
    ]);
  },
);

test("Given where the user stands, when the page puts it, then it is kept with the threads and given back", () => {
  const { threads, works } = threadsOf();
  threads.keepView({ seen: ["m1"], picked: "a.md" });
  expect([threads.view(), works]).toEqual([
    { seen: ["m1"], picked: "a.md" },
    [{ threads: [], view: { seen: ["m1"], picked: "a.md" } }],
  ]);
});
