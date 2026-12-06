import { expect, test } from "bun:test";
import { WrongMessage } from "../../../../../plugins/spot/server/message";
import type { Thread } from "../../../../../plugins/spot/server/thread";
import { Threads } from "../../../../../plugins/spot/server/threads";
import { thrown } from "../thrown";

type Told = [event: string, data: unknown];

// The threads, with each event they tell, as JSON then, as the pages get it.
function threadsOf(kept: Thread[] = []): { threads: Threads; told: Told[] } {
  const told: Told[] = [];
  const threads = new Threads(kept, (event, data) =>
    told.push([event, JSON.parse(JSON.stringify(data))]),
  );
  return { threads, told };
}

const CELL = { column: 2, header: "Role", text: "Owner" };

test("Given threads that the last run left with comments still waiting, when the server starts with them, then each keeps its comments without where they stood", () => {
  const { threads } = threadsOf([
    {
      id: "t1",
      path: "a.md",
      exchanges: [
        { id: "t1", comment: "Why?", progress: "running", interim: "Busy." },
        { id: "r1", comment: "And?", answer: "Yes." },
      ],
    },
    { id: "t2", path: "b.md", exchanges: [] },
  ]);
  expect(threads.all()).toEqual([
    {
      id: "t1",
      path: "a.md",
      exchanges: [
        { id: "t1", comment: "Why?", interim: "Busy." },
        { id: "r1", comment: "And?", answer: "Yes." },
      ],
    },
    { id: "t2", path: "b.md", exchanges: [] },
  ]);
});

test("Given a comment on lines with spaces at its ends, when the server takes it, then it opens a thread taken, tells it, and gives the mod the place and the comment", () => {
  const { threads, told } = threadsOf();
  const asked = threads.take("c1", {
    command: "comment",
    params: { path: "a.md", start: 2, end: 3, comment: " Why? " },
  });
  const opened = {
    id: "c1",
    path: "a.md",
    lines: { start: 2, end: 3 },
    exchanges: [{ id: "c1", comment: "Why?", progress: "taken" }],
  };
  expect([asked, told, threads.all()] as unknown).toEqual([
    { command: "comment", params: { path: "a.md", start: 2, end: 3, comment: "Why?" } },
    [["thread", opened]],
    [opened],
  ]);
});

test("Given a comment on the whole file, when the server takes it, then the thread has no lines and the mod gets the path alone", () => {
  const { threads, told } = threadsOf();
  const asked = threads.take("c1", { command: "comment", params: { path: "a.md", comment: "Hi" } });
  expect([asked, told]).toEqual([
    { command: "comment", params: { path: "a.md", comment: "Hi" } },
    [
      [
        "thread",
        { id: "c1", path: "a.md", exchanges: [{ id: "c1", comment: "Hi", progress: "taken" }] },
      ],
    ],
  ]);
});

test("Given a comment on a cell, when the server takes it, then the mod gets the line and the cell", () => {
  const { threads } = threadsOf();
  expect(
    threads.take("c1", {
      command: "comment",
      params: { path: "a.md", start: 4, end: 4, cell: CELL, comment: "Who?" },
    }),
  ).toEqual({
    command: "comment",
    params: { path: "a.md", start: 4, end: 4, cell: CELL, comment: "Who?" },
  });
});

test("Given a comment on removed lines of the pull request's diff, when the server takes it, then the thread is on those lines of the old side of the diff and the mod gets the diff and the side", () => {
  const { threads } = threadsOf();
  const asked = threads.take("c1", {
    command: "comment",
    params: { path: "a.ts", diff: true, start: 3, end: 4, side: "old", comment: "Why?" },
  });
  expect([asked, threads.all()] as unknown).toEqual([
    {
      command: "comment",
      params: { path: "a.ts", diff: true, start: 3, end: 4, side: "old", comment: "Why?" },
    },
    [
      {
        id: "c1",
        path: "a.ts",
        diff: true,
        lines: { start: 3, end: 4, side: "old" },
        exchanges: [{ id: "c1", comment: "Why?", progress: "taken" }],
      },
    ],
  ]);
});

test("Given a comment on a whole file of the pull request's diff, when the server takes it, then the thread is on the diff with no lines and the mod gets the path and the diff", () => {
  const { threads } = threadsOf();
  const asked = threads.take("c1", {
    command: "comment",
    params: { path: "a.ts", diff: true, comment: "Split it." },
  });
  expect([asked, threads.all()] as unknown).toEqual([
    { command: "comment", params: { path: "a.ts", diff: true, comment: "Split it." } },
    [
      {
        id: "c1",
        path: "a.ts",
        diff: true,
        exchanges: [{ id: "c1", comment: "Split it.", progress: "taken" }],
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
      exchanges: [{ id: "t1", comment: "Why?", answer: "Because." }],
    },
  ]);
  expect(threads.take("r1", { command: "reply", params: { thread: "t1", comment: "Ok" } })).toEqual(
    {
      command: "reply",
      params: {
        path: "a.ts",
        diff: true,
        start: 7,
        end: 7,
        side: "new",
        earlier: [{ comment: "Why?", answer: "Because." }],
        comment: "Ok",
      },
    },
  );
});

test("Given a question on no file, when the server takes it, then it opens a thread with no path and no lines, tells it, and the mod gets the question alone", () => {
  const { threads, told } = threadsOf();
  const asked = threads.take("q1", {
    command: "comment",
    params: { comment: " Where to start? " },
  });
  const opened = {
    id: "q1",
    exchanges: [{ id: "q1", comment: "Where to start?", progress: "taken" }],
  };
  expect([asked, told]).toEqual([
    { command: "comment", params: { comment: "Where to start?" } },
    [["thread", opened]],
  ]);
  expect(threads.all()).toEqual([opened as Thread]);
});

test("Given an answered question on no file, when the server takes a reply to it, then the mod gets the thread before it and the reply, with no place", () => {
  const { threads } = threadsOf([
    { id: "q1", exchanges: [{ id: "q1", comment: "Where to start?", answer: "At README.md." }] },
  ]);
  expect(
    threads.take("r1", { command: "reply", params: { thread: "q1", comment: "And?" } }),
  ).toEqual({
    command: "reply",
    params: { earlier: [{ comment: "Where to start?", answer: "At README.md." }], comment: "And?" },
  });
});

test("Given a comment on lines with no path, when the server takes it, then it refuses, naming the path, and opens no thread", () => {
  const { threads, told } = threadsOf();
  expect([
    thrown(() =>
      threads.take("c1", { command: "comment", params: { start: 1, end: 2, comment: "Hi" } }),
    ),
    told,
  ]).toEqual([
    {
      type: WrongMessage,
      message: 'a comment on lines must name their file by its "path"',
    },
    [],
  ]);
});

test("Given a comment on the pull request's diff with no path, when the server takes it, then it refuses, naming the path, and opens no thread", () => {
  const { threads, told } = threadsOf();
  expect([
    thrown(() => threads.take("c1", { command: "comment", params: { diff: true, comment: "Hi" } })),
    told,
  ]).toEqual([
    {
      type: WrongMessage,
      message: 'a comment on the pull request\'s diff must name its file by its "path"',
    },
    [],
  ]);
});

test("Given a comment whose path is empty, when the server takes it, then it refuses, naming the path", () => {
  const { threads } = threadsOf();
  expect(
    thrown(() => threads.take("c1", { command: "comment", params: { path: "", comment: "Hi" } })),
  ).toEqual({
    type: WrongMessage,
    message:
      "a comment's \"path\" must be the path of a file from the repository's top, or left out for a question on no file",
  });
});

const COMMENT = 'a comment\'s "comment" must be the text that the user wrote';

test("Given a comment of spaces alone, when the server takes it, then it refuses, naming the comment", () => {
  const { threads } = threadsOf();
  expect(
    thrown(() => threads.take("c1", { command: "comment", params: { path: "a", comment: " " } })),
  ).toEqual({ type: WrongMessage, message: COMMENT });
});

test("Given a comment that is no text, when the server takes it, then it refuses, naming the comment", () => {
  const { threads } = threadsOf();
  expect(
    thrown(() => threads.take("c1", { command: "comment", params: { path: "a", comment: 1 } })),
  ).toEqual({ type: WrongMessage, message: COMMENT });
});

test("Given a thread on a cell with an answered comment and an interrupted reply, when the server takes a reply to it, then the thread gains the reply, tells it, and the mod gets the thread's place, each comment before with its answer where it came, and the reply", () => {
  const before = [
    { id: "t1", comment: "Why?", handoff: "Handed on.", answer: "Because." },
    { id: "r0", comment: "And?", interrupted: true as const },
  ];
  const { threads, told } = threadsOf([
    { id: "t1", path: "a.md", lines: { start: 4, end: 4, cell: CELL }, exchanges: [...before] },
  ]);
  const asked = threads.take("r1", {
    command: "reply",
    params: { thread: "t1", comment: "More " },
  });
  const changed = {
    id: "t1",
    path: "a.md",
    lines: { start: 4, end: 4, cell: CELL },
    exchanges: [...before, { id: "r1", comment: "More", progress: "taken" }],
  };
  expect([asked, told]).toEqual([
    {
      command: "reply",
      params: {
        path: "a.md",
        start: 4,
        end: 4,
        cell: CELL,
        earlier: [{ comment: "Why?", answer: "Because." }, { comment: "And?" }],
        comment: "More",
      },
    },
    [["thread", changed]],
  ]);
});

test("Given no thread of the id, when the server takes a reply to it, then it refuses, naming the thread", () => {
  const { threads } = threadsOf();
  expect(
    thrown(() => threads.take("r1", { command: "reply", params: { thread: "t9", comment: "x" } })),
  ).toEqual({
    type: WrongMessage,
    message: 'a reply\'s "thread" must be the id of a thread on the page',
  });
});

test("Given a command other than a comment or a reply, when the server takes it, then it passes as it came and nothing is told", () => {
  const { threads, told } = threadsOf();
  const asked = { command: "tree", params: { a: 1 } };
  expect([threads.take("c1", asked), told]).toEqual([asked, []]);
});

// A thread whose comment stands at `progress`, or has ended where it's undefined.
function standing(progress: Thread["exchanges"][number]["progress"]): Thread {
  return {
    id: "t1",
    path: "a.md",
    exchanges: [{ id: "t1", comment: "Why?", ...(progress && { progress }) }],
  };
}

function openedTaken(): { threads: Threads; told: Told[] } {
  const made = threadsOf();
  made.threads.take("t1", { command: "comment", params: { path: "a.md", comment: "Why?" } });
  made.told.length = 0;
  return made;
}

test("Given a comment taken, when it advances to waiting, then it stands at waiting and the thread is told", () => {
  const { threads, told } = openedTaken();
  threads.advance("t1", "waiting");
  expect(told).toEqual([["thread", standing("waiting")]]);
});

test("Given a comment running, when word of waiting comes late, then it stays running and nothing is told", () => {
  const { threads, told } = openedTaken();
  threads.advance("t1", "running");
  threads.advance("t1", "waiting");
  expect([told, threads.all()]).toEqual([[["thread", standing("running")]], [standing("running")]]);
});

test("Given a comment running, when word of running comes again, then nothing more is told", async () => {
  const { threads, told } = openedTaken();
  threads.advance("t1", "running");
  told.length = 0;
  threads.advance("t1", "running");
  expect(told).toEqual([]);
});

test("Given a comment whose turn has ended, when it advances, then nothing changes or is told", () => {
  const { threads, told } = openedTaken();
  threads.end("t1", { answer: "A." });
  told.length = 0;
  threads.advance("t1", "running");
  expect(told).toEqual([]);
});

test("Given no thread holds the id, when it advances, then nothing is told", () => {
  const { threads, told } = openedTaken();
  threads.advance("x", "running");
  expect(told).toEqual([]);
});

test("Given a comment taken, when a quick word comes, then it holds the word and the thread is told", () => {
  const { threads, told } = openedTaken();
  threads.putInterim("t1", "Busy.");
  expect(told).toEqual([
    [
      "thread",
      {
        ...standing("taken"),
        exchanges: [{ id: "t1", comment: "Why?", progress: "taken", interim: "Busy." }],
      },
    ],
  ]);
});

test("Given a comment waiting, when a quick word comes, then it holds the word", () => {
  const { threads } = openedTaken();
  threads.advance("t1", "waiting");
  threads.putInterim("t1", "Busy.");
  expect(threads.all()[0]?.exchanges).toEqual([
    { id: "t1", comment: "Why?", progress: "waiting", interim: "Busy." },
  ]);
});

test("Given a comment running, when a quick word comes, then it is left out and nothing is told", () => {
  const { threads, told } = openedTaken();
  threads.advance("t1", "running");
  told.length = 0;
  threads.putInterim("t1", "Busy.");
  expect([told, threads.all()]).toEqual([[], [standing("running")]]);
});

test("Given a comment running, when a handoff comes, then it holds the note, still running, and the thread is told", () => {
  const { threads, told } = openedTaken();
  threads.advance("t1", "running");
  told.length = 0;
  threads.putHandoff("t1", "Handed on.");
  const changed = {
    ...standing("running"),
    exchanges: [{ id: "t1", comment: "Why?", progress: "running", handoff: "Handed on." }],
  };
  expect(told).toEqual([["thread", changed]]);
});

test("Given a comment running, when its turn ends with an answer, then it holds the answer in place of where it stood", () => {
  const { threads, told } = openedTaken();
  threads.advance("t1", "running");
  told.length = 0;
  threads.end("t1", { answer: "Because." });
  expect(told).toEqual([
    [
      "thread",
      { ...standing(undefined), exchanges: [{ id: "t1", comment: "Why?", answer: "Because." }] },
    ],
  ]);
});

test("Given a comment running, when its turn is interrupted, then it holds interrupted in place of where it stood", () => {
  const { threads } = openedTaken();
  threads.end("t1", { interrupted: true });
  expect(threads.all()[0]?.exchanges).toEqual([{ id: "t1", comment: "Why?", interrupted: true }]);
});

test("Given a thread that a comment opened, when the comment is withdrawn, then the thread leaves the page and resolved is told", () => {
  const { threads, told } = openedTaken();
  threads.withdraw("t1");
  expect([threads.all(), told]).toEqual([[], [["resolved", { id: "t1" }]]]);
});

test("Given a thread with a reply, when the reply is withdrawn, then the thread keeps its comment alone and is told", () => {
  const { threads, told } = openedTaken();
  threads.take("r1", { command: "reply", params: { thread: "t1", comment: "And?" } });
  told.length = 0;
  threads.withdraw("r1");
  expect(told).toEqual([["thread", standing("taken")]]);
});

test("Given no thread holds the id, when it is withdrawn, then nothing is told", () => {
  const { threads, told } = openedTaken();
  threads.withdraw("x");
  expect(told).toEqual([]);
});

test("Given a thread, when it is resolved, then it leaves the page, resolved is told, and it gives true", () => {
  const { threads, told } = openedTaken();
  expect([threads.resolve("t1"), threads.all(), told]).toEqual([
    true,
    [],
    [["resolved", { id: "t1" }]],
  ]);
});

test("Given no thread of the id, when it is resolved, then it gives false and nothing is told", () => {
  const { threads, told } = openedTaken();
  expect([threads.resolve("x"), told]).toEqual([false, []]);
});
