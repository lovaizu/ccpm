import { expect, test } from "bun:test";
import { WrongMessage } from "../../../../../plugins/spot/server/message";
import type { Thread } from "../../../../../plugins/spot/server/thread";
import { Threads } from "../../../../../plugins/spot/server/threads";
import { thrown } from "../thrown";

type Told = [event: string, data: unknown];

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
        { id: "t1", comment: "Why?", progress: "running", handoff: "Handed on." },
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
        { id: "t1", comment: "Why?", handoff: "Handed on." },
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

test("Given a comment on lines with selected text, when the server takes it, then the thread's lines hold the text and the mod gets it", () => {
  const { threads } = threadsOf();
  const asked = threads.take("c1", {
    command: "comment",
    params: { path: "a.md", start: 3, end: 4, text: "the words", comment: "Why?" },
  });
  expect([asked, threads.all()] as unknown).toEqual([
    {
      command: "comment",
      params: { path: "a.md", start: 3, end: 4, text: "the words", comment: "Why?" },
    },
    [
      {
        id: "c1",
        path: "a.md",
        lines: { start: 3, end: 4, text: "the words" },
        exchanges: [{ id: "c1", comment: "Why?", progress: "taken" }],
      },
    ],
  ]);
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

function handedOnBelowAReply(): { threads: Threads; told: Told[] } {
  const made = openedTaken();
  made.threads.putHandoff("t1", "Handed on.");
  made.threads.take("r1", { command: "reply", params: { thread: "t1", comment: "Yet?" } });
  made.threads.end("r1", { answer: "Not yet." });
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

test("Given a comment whose turn ended with an answer, when a subagent takes up its work, then it stands running, its answer as its handoff, and the thread is told", () => {
  const { threads, told } = openedTaken();
  threads.end("t1", { answer: "That waits." });
  told.length = 0;
  threads.resume("t1");
  const changed = {
    ...standing("running"),
    exchanges: [{ id: "t1", comment: "Why?", progress: "running", handoff: "That waits." }],
  };
  expect([told, threads.working("t1")]).toEqual([[["thread", changed]], ["t1"]]);
});

test("Given a comment handed on whose report's turn ended with an answer, when another subagent takes up its work, then its handoff before stays as said, and its answer stands as its handoff", () => {
  const { threads } = openedTaken();
  threads.putHandoff("t1", "Handed on.");
  threads.end("t1", { answer: "That waits." });
  threads.resume("t1");
  expect(threads.all()[0]?.exchanges).toEqual([
    {
      id: "t1",
      comment: "Why?",
      progress: "running",
      said: [{ text: "Handed on." }],
      handoff: "That waits.",
    },
  ]);
});

test("Given a comment handed on, when its work is taken up again twice below a later reply, then each text said on it stays, in the order it came, where it showed", () => {
  const { threads } = handedOnBelowAReply();
  threads.end("t1", { answer: "First." });
  threads.resume("t1");
  threads.end("t1", { answer: "Second." });
  threads.resume("t1");
  threads.end("t1", { answer: "Third." });
  expect(threads.all()[0]?.exchanges[0]).toEqual({
    id: "t1",
    comment: "Why?",
    said: [{ text: "Handed on." }, { text: "First.", at: { after: "r1", nth: 1 } }],
    handoff: "Second.",
    handoffAt: { after: "r1", nth: 2 },
    answer: "Third.",
    endingAt: { after: "r1", nth: 3 },
  });
});

test("Given a comment taken up again with a text said before, when its running work is passed on to a later reply, then the text said before stays and its handoff stands as its answer", () => {
  const { threads } = openedTaken();
  threads.putHandoff("t1", "Handed on.");
  threads.end("t1", { answer: "First." });
  threads.resume("t1");
  threads.passOn("t1");
  expect(threads.all()[0]?.exchanges).toEqual([
    { id: "t1", comment: "Why?", said: [{ text: "Handed on." }], answer: "First." },
  ]);
});

test("Given a comment whose work runs, when a subagent takes it up too, then it stands as it was and nothing is told", () => {
  const { threads, told } = openedTaken();
  threads.advance("t1", "running");
  told.length = 0;
  threads.resume("t1");
  expect([told, threads.all()]).toEqual([[], [standing("running")]]);
});

test("Given a comment running with its turn's text as its handoff, when its work is put after other work, then it waits its turn with that handoff, and the thread is told", () => {
  const { threads, told } = openedTaken();
  threads.advance("t1", "running");
  threads.putHandoff("t1", "That waits for a.md.");
  told.length = 0;
  threads.defer("t1");
  const changed = {
    ...standing("deferred"),
    exchanges: [
      { id: "t1", comment: "Why?", progress: "deferred", handoff: "That waits for a.md." },
    ],
  };
  expect([told, threads.working("t1")]).toEqual([[["thread", changed]], []]);
});

test("Given a comment handed on whose report's turn ended with an answer, when its work is put after other work, then it waits its turn, its handoff before kept as said, its answer as its handoff", () => {
  const { threads } = openedTaken();
  threads.putHandoff("t1", "Handed on.");
  threads.end("t1", { answer: "That waits." });
  threads.defer("t1");
  expect(threads.all()[0]?.exchanges).toEqual([
    {
      id: "t1",
      comment: "Why?",
      progress: "deferred",
      said: [{ text: "Handed on." }],
      handoff: "That waits.",
    },
  ]);
});

test("Given a comment waiting its turn, when a subagent takes up its work, then it stands running with its handoff, and the thread is told", () => {
  const { threads, told } = openedTaken();
  threads.putHandoff("t1", "That waits for a.md.");
  threads.defer("t1");
  told.length = 0;
  threads.resume("t1");
  expect([told.length, threads.working("t1"), threads.all()[0]?.exchanges[0]?.handoff]).toEqual([
    1,
    ["t1"],
    "That waits for a.md.",
  ]);
});

test("Given a comment waiting its turn, when the mod tells it running, then it still waits its turn and nothing is told", () => {
  const { threads, told } = openedTaken();
  threads.defer("t1");
  told.length = 0;
  threads.advance("t1", "running");
  expect([told, threads.all()]).toEqual([[], [standing("deferred")]]);
});

test("Given a thread resolved, when its comment's work is put after other work, then nothing is told", () => {
  const { threads, told } = openedTaken();
  threads.resolve("t1");
  told.length = 0;
  threads.defer("t1");
  expect([told, threads.all()]).toEqual([[], []]);
});

test("Given a comment handed on whose subagent still runs, when a later reply of its thread takes the subagent on, then its handoff stands as its answer, it no longer runs, and the thread is told", () => {
  const { threads, told } = openedTaken();
  threads.advance("t1", "running");
  threads.putHandoff("t1", "Handed on.");
  told.length = 0;
  threads.passOn("t1");
  const changed = {
    ...standing("running"),
    exchanges: [{ id: "t1", comment: "Why?", answer: "Handed on." }],
  };
  expect([told, threads.working("t1")]).toEqual([[["thread", changed]], []]);
});

test("Given a comment answered with a handoff, when a later reply of its thread takes its subagent on, then it stands as it was and nothing is told", () => {
  const { threads, told } = openedTaken();
  threads.putHandoff("t1", "Handed on.");
  threads.end("t1", { answer: "Counted." });
  told.length = 0;
  threads.passOn("t1");
  expect([told, threads.all()[0]?.exchanges]).toEqual([
    [],
    [{ id: "t1", comment: "Why?", handoff: "Handed on.", answer: "Counted." }],
  ]);
});

test("Given a comment whose own turn runs with no handoff, when a later reply of its thread takes a subagent on, then it stands as it was and nothing is told", () => {
  const { threads, told } = openedTaken();
  threads.advance("t1", "running");
  told.length = 0;
  threads.passOn("t1");
  expect([told, threads.all()]).toEqual([[], [standing("running")]]);
});

test("Given a comment handed on and a later reply answered, when the comment's answer comes, then it shows below the reply's answer", () => {
  const { threads } = handedOnBelowAReply();
  threads.end("t1", { answer: "Done." });
  expect(threads.all()[0]?.exchanges).toEqual([
    {
      id: "t1",
      comment: "Why?",
      handoff: "Handed on.",
      answer: "Done.",
      endingAt: { after: "r1", nth: 1 },
    },
    { id: "r1", comment: "Yet?", answer: "Not yet." },
  ]);
});

test("Given a comment's answer below a later reply still running, when the reply's answer comes, then it shows below the comment's answer", () => {
  const { threads } = openedTaken();
  threads.take("r1", { command: "reply", params: { thread: "t1", comment: "Yet?" } });
  threads.end("t1", { answer: "Done." });
  threads.end("r1", { failed: "spot: an error ended Claude Code's turn." });
  expect(threads.all()[0]?.exchanges.map((exchange) => exchange.endingAt)).toEqual([
    { after: "r1", nth: 1 },
    { after: "r1", nth: 2 },
  ]);
});

test("Given a comment with a later reply, when its turn hands it on, then its handoff shows below the reply", () => {
  const { threads } = openedTaken();
  threads.take("r1", { command: "reply", params: { thread: "t1", comment: "Yet?" } });
  threads.putHandoff("t1", "Handed on.");
  expect(threads.all()[0]?.exchanges[0]?.handoffAt).toEqual({ after: "r1", nth: 1 });
});

test("Given a comment's answer below a later reply, when its work is put after other work, then its handoff shows where the answer showed", () => {
  const { threads } = openedTaken();
  threads.take("r1", { command: "reply", params: { thread: "t1", comment: "Yet?" } });
  threads.end("t1", { answer: "That waits." });
  threads.defer("t1");
  expect(threads.all()[0]?.exchanges[0]).toEqual({
    id: "t1",
    comment: "Why?",
    progress: "deferred",
    handoff: "That waits.",
    handoffAt: { after: "r1", nth: 1 },
  });
});

test("Given a comment answered in place, when a subagent takes up its work, then its handoff shows in place too", () => {
  const { threads } = openedTaken();
  threads.end("t1", { answer: "That waits." });
  threads.take("r1", { command: "reply", params: { thread: "t1", comment: "Yet?" } });
  threads.resume("t1");
  expect(threads.all()[0]?.exchanges[0]).toEqual({
    id: "t1",
    comment: "Why?",
    progress: "running",
    handoff: "That waits.",
  });
});

test("Given a comment whose handoff shows below a later reply, when the reply takes its subagent on, then its answer shows where the handoff showed", () => {
  const { threads } = openedTaken();
  threads.advance("t1", "running");
  threads.take("r1", { command: "reply", params: { thread: "t1", comment: "Yet?" } });
  threads.putHandoff("t1", "Handed on.");
  threads.passOn("t1");
  expect(threads.all()[0]?.exchanges[0]).toEqual({
    id: "t1",
    comment: "Why?",
    answer: "Handed on.",
    endingAt: { after: "r1", nth: 1 },
  });
});

// The comment of openedTaken as a second handoff stands, which each test adds to.
const HANDED_ON_AGAIN = {
  id: "t1",
  comment: "Why?",
  progress: "taken",
  handoff: "Handed on again.",
} as const;

test("Given a comment whose handoff shows below a reply since withdrawn, when a new handoff comes, then the handoff before stays as said and the new one shows below it", () => {
  const { threads } = openedTaken();
  threads.take("r1", { command: "reply", params: { thread: "t1", comment: "Yet?" } });
  threads.putHandoff("t1", "Handed on.");
  threads.withdraw("r1", "spot: Claude Code didn't take the reply");
  threads.putHandoff("t1", "Handed on again.");
  expect(threads.all()[0]?.exchanges[0]).toEqual({
    ...HANDED_ON_AGAIN,
    said: [{ text: "Handed on.", at: { after: "r1", nth: 1 } }],
    handoffAt: { after: "r1", nth: 2 },
  });
});

test("Given a comment handed on in place, when its report's turn hands it on again, then the handoff before stays as said and the new one stands as its handoff, in place", () => {
  const { threads } = openedTaken();
  threads.putHandoff("t1", "Handed on.");
  threads.putHandoff("t1", "Handed on again.");
  expect(threads.all()[0]?.exchanges[0]).toEqual({
    ...HANDED_ON_AGAIN,
    said: [{ text: "Handed on." }],
  });
});

test("Given a comment handed on with a later reply answered, when its report's turn hands it on again, then the handoff before stays in place as said and the new one shows below the reply's answer", () => {
  const { threads } = handedOnBelowAReply();
  threads.putHandoff("t1", "Handed on again.");
  expect(threads.all()[0]?.exchanges[0]).toEqual({
    ...HANDED_ON_AGAIN,
    said: [{ text: "Handed on." }],
    handoffAt: { after: "r1", nth: 1 },
  });
});

// The comment t1 of `threads` once two reports' turns on it have ended with answers.
function answeredTwice(threads: Threads): unknown {
  threads.end("t1", { answer: "First." });
  threads.end("t1", { answer: "Second." });
  return threads.all()[0]?.exchanges[0];
}

const ANSWERED_AGAIN = { id: "t1", comment: "Why?", answer: "Second." } as const;

test("Given a comment handed on in place whose report's turn ended with an answer, when another report's turn ends with an answer, then its handoff and first answer stay as said, in the order they came, and the new one stands as its answer, in place", () => {
  const { threads } = openedTaken();
  threads.putHandoff("t1", "Handed on.");
  expect(answeredTwice(threads)).toEqual({
    ...ANSWERED_AGAIN,
    said: [{ text: "Handed on." }, { text: "First." }],
  });
});

test("Given a comment handed on with a later reply answered, when two answers come for the comment, then the first stays as said where it showed, and the second shows below it", () => {
  const { threads } = handedOnBelowAReply();
  expect(answeredTwice(threads)).toEqual({
    ...ANSWERED_AGAIN,
    said: [{ text: "Handed on." }, { text: "First.", at: { after: "r1", nth: 1 } }],
    endingAt: { after: "r1", nth: 2 },
  });
});

test("Given a comment whose report's turn ended with an answer, when the next report's turn hands it on again, then its handoff and answer stay as said, in the order they came, and the new handoff stands below them", () => {
  const { threads } = openedTaken();
  threads.putHandoff("t1", "Handed on.");
  threads.end("t1", { answer: "First." });
  threads.putHandoff("t1", "Handed on again.");
  expect(threads.all()[0]?.exchanges[0]).toEqual({
    id: "t1",
    comment: "Why?",
    said: [{ text: "Handed on." }, { text: "First." }],
    handoff: "Handed on again.",
  });
});

test("Given a comment whose turn ended with an answer, when the next turn on it is interrupted, then the answer stays as said and it holds interrupted", () => {
  const { threads } = openedTaken();
  threads.end("t1", { answer: "First." });
  threads.end("t1", { interrupted: true });
  expect(threads.all()[0]?.exchanges[0]).toEqual({
    id: "t1",
    comment: "Why?",
    said: [{ text: "First." }],
    interrupted: true,
  });
});

test("Given a comment whose turn was interrupted, when an answer comes for it, then it holds the answer alone", () => {
  const { threads } = openedTaken();
  threads.end("t1", { interrupted: true });
  threads.end("t1", { answer: "Done." });
  expect(threads.all()[0]?.exchanges[0]).toEqual({ id: "t1", comment: "Why?", answer: "Done." });
});

test("Given a comment running, when its turn is interrupted, then it holds interrupted in place of where it stood", () => {
  const { threads } = openedTaken();
  threads.end("t1", { interrupted: true });
  expect(threads.all()[0]?.exchanges).toEqual([{ id: "t1", comment: "Why?", interrupted: true }]);
});

test("Given a comment running, when its work fails, then it holds why in place of where it stood", () => {
  const { threads } = openedTaken();
  threads.end("t1", { failed: "spot: an error ended Claude Code's turn." });
  expect(threads.all()[0]?.exchanges).toEqual([
    { id: "t1", comment: "Why?", failed: "spot: an error ended Claude Code's turn." },
  ]);
});

test("Given a thread that a comment opened, when the comment is withdrawn, then the thread leaves the page and resolved is told", () => {
  const { threads, told } = openedTaken();
  threads.withdraw("t1", "spot: Claude Code didn't take the comment");
  expect([threads.all(), told]).toEqual([[], [["resolved", { id: "t1" }]]]);
});

test("Given a thread with a reply, when the reply is withdrawn, then the thread keeps its comment alone and is told", () => {
  const { threads, told } = openedTaken();
  threads.take("r1", { command: "reply", params: { thread: "t1", comment: "And?" } });
  told.length = 0;
  threads.withdraw("r1", "spot: Claude Code didn't take the reply");
  expect(told).toEqual([["thread", standing("taken")]]);
});

test("Given no thread holds the id, when it is withdrawn, then nothing is told", () => {
  const { threads, told } = openedTaken();
  threads.withdraw("x", "spot: Claude Code didn't take the comment");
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

const COLOR = {
  question: "Which color do you prefer?",
  header: "Color",
  options: [
    { label: "Red (Recommended)", description: "A warm, bold color." },
    { label: "Blue", description: "A cool, calm color." },
  ],
  multiSelect: false,
};
const FRUITS = {
  question: "Which fruits do you like?",
  header: "Fruits",
  options: [
    { label: "Apple", description: "Crisp and sweet." },
    { label: "Plum", description: "Tart and rich." },
  ],
  multiSelect: true,
};

function running(): { threads: Threads; told: Told[] } {
  const made = threadsOf();
  made.threads.take("c1", { command: "comment", params: { comment: "Pick one." } });
  made.threads.advance("c1", "running");
  made.told.length = 0;
  return made;
}

test("Given threads that the last run left with a card still open and one ended, when the server starts with them, then the open card ends with no answers and the ended one stays", () => {
  const ended = { questions: [COLOR], answers: { [COLOR.question]: "Blue" }, ended: true as const };
  const { threads } = threadsOf([
    {
      id: "c1",
      exchanges: [
        {
          id: "c1",
          comment: "Pick one.",
          progress: "running",
          choices: [ended, { questions: [FRUITS] }],
        },
      ],
    },
  ]);
  expect(threads.all()).toEqual([
    {
      id: "c1",
      exchanges: [
        { id: "c1", comment: "Pick one.", choices: [ended, { questions: [FRUITS], ended: true }] },
      ],
    },
  ]);
});

test("Given a comment running, when its turn asks questions, then it holds an open card of them and the thread is told", () => {
  const { threads, told } = running();
  threads.ask("c1", [COLOR, FRUITS]);
  const thread = {
    id: "c1",
    exchanges: [
      {
        id: "c1",
        comment: "Pick one.",
        progress: "running",
        choices: [{ questions: [COLOR, FRUITS] }],
      },
    ],
  };
  expect([told, threads.all()] as unknown).toEqual([[["thread", thread]], [thread]]);
});

test("Given a comment with an ended card, when its turn asks again, then the new card opens after it", () => {
  const { threads } = running();
  threads.ask("c1", [COLOR]);
  threads.endChoice("c1", undefined);
  threads.ask("c1", [FRUITS]);
  expect(threads.all()[0]?.exchanges[0]?.choices).toEqual([
    { questions: [COLOR], ended: true },
    { questions: [FRUITS] },
  ]);
});

test("Given no thread holds the id, when a question comes, then nothing is told", () => {
  const { threads, told } = threadsOf();
  threads.ask("c1", [COLOR]);
  expect([told, threads.all()]).toEqual([[], []]);
});

test("Given an open card, when the page answers each of its questions, then it takes the answers, telling nothing, as the mod ends the card", () => {
  const { threads, told } = running();
  threads.ask("c1", [COLOR, FRUITS]);
  told.length = 0;
  expect([
    threads.choose("c1", { [COLOR.question]: "Blue", [FRUITS.question]: "Apple, Plum" }),
    told,
  ]).toEqual([true, []]);
});

test("Given an open card that took the page's answer, when the page answers again, then it takes none", () => {
  const { threads } = running();
  threads.ask("c1", [COLOR]);
  threads.choose("c1", { [COLOR.question]: "Blue" });
  expect(threads.choose("c1", { [COLOR.question]: "Red (Recommended)" })).toBe(false);
});

test("Given a card that ended, when the page answers it, then it takes none", () => {
  const { threads } = running();
  threads.ask("c1", [COLOR]);
  threads.endChoice("c1", { [COLOR.question]: "Blue" });
  expect(threads.choose("c1", { [COLOR.question]: "Blue" })).toBe(false);
});

test("Given a comment with no card, when the page answers it, then it takes none", () => {
  const { threads } = running();
  expect(threads.choose("c1", { [COLOR.question]: "Blue" })).toBe(false);
});

test("Given no thread holds the id, when the page answers a card, then it takes none", () => {
  const { threads } = threadsOf();
  expect(threads.choose("c1", { [COLOR.question]: "Blue" })).toBe(false);
});

test("Given an open card of two questions, when the page answers one, then it refuses, naming the card's questions, and takes none", () => {
  const { threads } = running();
  threads.ask("c1", [COLOR, FRUITS]);
  expect([
    thrown(() => threads.choose("c1", { [COLOR.question]: "Blue" })),
    threads.choose("c1", { [COLOR.question]: "Blue", [FRUITS.question]: "Apple" }),
  ]).toEqual([
    {
      type: WrongMessage,
      message:
        'an answer to a card must answer each of its questions, and no other, with text: ["Which color do you prefer?","Which fruits do you like?"]',
    },
    true,
  ]);
});

test("Given an open card, when the page answers a question it doesn't hold, then it refuses, naming the card's questions", () => {
  const { threads } = running();
  threads.ask("c1", [COLOR]);
  expect(thrown(() => threads.choose("c1", { "Which size?": "Large" }))).toEqual({
    type: WrongMessage,
    message:
      'an answer to a card must answer each of its questions, and no other, with text: ["Which color do you prefer?"]',
  });
});

test("Given an open card, when the page answers with spaces alone, then it refuses, naming the card's questions", () => {
  const { threads } = running();
  threads.ask("c1", [COLOR]);
  expect(thrown(() => threads.choose("c1", { [COLOR.question]: " " }))).toEqual({
    type: WrongMessage,
    message:
      'an answer to a card must answer each of its questions, and no other, with text: ["Which color do you prefer?"]',
  });
});

test("Given an open card, when the mod ends it with answers, then the card holds them, ended, and the thread is told", () => {
  const { threads, told } = running();
  threads.ask("c1", [COLOR]);
  told.length = 0;
  threads.endChoice("c1", { [COLOR.question]: "Green" });
  const choices = [{ questions: [COLOR], answers: { [COLOR.question]: "Green" }, ended: true }];
  expect(told).toEqual([
    [
      "thread",
      { id: "c1", exchanges: [{ id: "c1", comment: "Pick one.", progress: "running", choices }] },
    ],
  ]);
});

test("Given an open card, when the mod ends it with no answers, then the card is ended with none", () => {
  const { threads } = running();
  threads.ask("c1", [COLOR]);
  threads.endChoice("c1", undefined);
  expect(threads.all()[0]?.exchanges[0]?.choices).toEqual([{ questions: [COLOR], ended: true }]);
});

test("Given a card that took the page's answer and ended, when the turn asks again and the page answers, then the new card takes the answer", () => {
  const { threads } = running();
  threads.ask("c1", [COLOR]);
  threads.choose("c1", { [COLOR.question]: "Blue" });
  threads.endChoice("c1", { [COLOR.question]: "Blue" });
  threads.ask("c1", [FRUITS]);
  expect(threads.choose("c1", { [FRUITS.question]: "Plum" })).toBe(true);
});

test("Given a card that ended, when the mod ends it again, then nothing is told", () => {
  const { threads, told } = running();
  threads.ask("c1", [COLOR]);
  threads.endChoice("c1", undefined);
  told.length = 0;
  threads.endChoice("c1", { [COLOR.question]: "Blue" });
  expect(told).toEqual([]);
});

const BASH = { request: "p1", tool: "Bash", input: { command: "touch made.txt" } };
const EDIT = { request: "p2", tool: "Edit", input: { file_path: "/work/a.md" } };

test("Given threads that the last run left with a permission request still open and one denied, when the server starts with them, then the open one ends with no decision and the denied one stays", () => {
  const denied = { ...EDIT, decision: "deny" as const, ended: true as const };
  const { threads } = threadsOf([
    {
      id: "c1",
      exchanges: [{ id: "c1", comment: "Make it.", permissions: [denied, { ...BASH }] }],
    },
  ]);
  expect(threads.all()[0]?.exchanges[0]?.permissions).toEqual([denied, { ...BASH, ended: true }]);
});

test("Given a comment running, when its work makes a permission request, then it holds an open card of it, the thread is told, and it gives true", () => {
  const { threads, told } = running();
  const opened = threads.requestPermission("c1", BASH);
  const thread = {
    id: "c1",
    exchanges: [{ id: "c1", comment: "Pick one.", progress: "running", permissions: [BASH] }],
  };
  expect([opened, told, threads.all()] as unknown).toEqual([true, [["thread", thread]], [thread]]);
});

test("Given a comment with an open permission request, when its work makes another, then both are open, the new one after", () => {
  const { threads } = running();
  threads.requestPermission("c1", BASH);
  threads.requestPermission("c1", EDIT);
  expect(threads.all()[0]?.exchanges[0]?.permissions).toEqual([BASH, EDIT]);
});

test("Given no thread holds the id, when a permission request comes, then nothing is told and it gives false", () => {
  const { threads, told } = threadsOf();
  expect([threads.requestPermission("c1", BASH), told]).toEqual([false, []]);
});

test("Given an open permission request, when the page allows it, then the card ends with allow, the thread is told, and it gives true", () => {
  const { threads, told } = running();
  threads.requestPermission("c1", BASH);
  told.length = 0;
  const ended = threads.endPermission("c1", "p1", "allow");
  const permissions = [{ ...BASH, decision: "allow", ended: true }];
  expect([ended, told]).toEqual([
    true,
    [
      [
        "thread",
        {
          id: "c1",
          exchanges: [{ id: "c1", comment: "Pick one.", progress: "running", permissions }],
        },
      ],
    ],
  ]);
});

test("Given an open permission request, when it is settled elsewhere, then the card ends with no decision", () => {
  const { threads } = running();
  threads.requestPermission("c1", BASH);
  threads.endPermission("c1", "p1", undefined);
  expect(threads.all()[0]?.exchanges[0]?.permissions).toEqual([{ ...BASH, ended: true }]);
});

test("Given two open permission requests, when the page denies the second, then only the second ends", () => {
  const { threads } = running();
  threads.requestPermission("c1", BASH);
  threads.requestPermission("c1", EDIT);
  threads.endPermission("c1", "p2", "deny");
  expect(threads.all()[0]?.exchanges[0]?.permissions).toEqual([
    BASH,
    { ...EDIT, decision: "deny", ended: true },
  ]);
});

test("Given a permission request that ended, when it is ended again, then nothing is told and it gives false", () => {
  const { threads, told } = running();
  threads.requestPermission("c1", BASH);
  threads.endPermission("c1", "p1", undefined);
  told.length = 0;
  expect([threads.endPermission("c1", "p1", "allow"), told]).toEqual([false, []]);
});

test("Given a comment with no permission request, when a request of it is ended, then it gives false", () => {
  const { threads } = running();
  expect(threads.endPermission("c1", "p1", "allow")).toBe(false);
});

test("Given no thread holds the id, when a permission request of it is ended, then it gives false", () => {
  const { threads } = threadsOf();
  expect(threads.endPermission("c1", "p1", "allow")).toBe(false);
});

function replyEnded(ending: Record<string, unknown>): { threads: Threads; told: Told[] } {
  return threadsOf([
    {
      id: "t1",
      path: "a.md",
      lines: { start: 2, end: 2 },
      exchanges: [
        { id: "t1", comment: "Why?", answer: "Because." },
        {
          id: "r1",
          comment: "Change it.",
          handoff: "Handed on.",
          choices: [{ questions: [], ended: true }],
          ...ending,
        },
      ],
    },
  ]);
}

test("Given a reply whose work failed, when the page sends it again, then it stands taken with none of what its work said, the thread is told, and the mod gets the reply under its own id with the thread before it", () => {
  const { threads, told } = replyEnded({ failed: "spot: it failed." });
  const held = threads.sendAgain({ exchange: "r1" });
  const again = {
    id: "t1",
    path: "a.md",
    lines: { start: 2, end: 2 },
    exchanges: [
      { id: "t1", comment: "Why?", answer: "Because." },
      { id: "r1", comment: "Change it.", progress: "taken" },
    ],
  };
  expect([held, told]).toEqual([
    {
      id: "r1",
      command: "reply",
      params: {
        path: "a.md",
        start: 2,
        end: 2,
        earlier: [{ comment: "Why?", answer: "Because." }],
        comment: "Change it.",
      },
    },
    [["thread", again]],
  ]);
});

test("Given a comment that opened its thread, interrupted, when the page sends it again, then the mod gets the comment under its own id, with its place", () => {
  const { threads } = threadsOf([
    {
      id: "t1",
      path: "a.md",
      exchanges: [{ id: "t1", comment: "Why?", interrupted: true }],
    },
  ]);
  expect(threads.sendAgain({ exchange: "t1" })).toEqual({
    id: "t1",
    command: "comment",
    params: { path: "a.md", comment: "Why?" },
  });
});

const NOT_AGAIN =
  'a command to send again must name by its "exchange" the id of a comment or reply on the page whose work was interrupted or failed';

test("Given a reply answered, when the page sends it again, then it refuses, naming what it sends again, and tells nothing", () => {
  const { threads, told } = replyEnded({ answer: "Done." });
  expect([thrown(() => threads.sendAgain({ exchange: "r1" })), told]).toEqual([
    { type: WrongMessage, message: NOT_AGAIN },
    [],
  ]);
});

test("Given no comment or reply of the id, when the page sends it again, then it refuses, naming what it sends again", () => {
  const { threads } = replyEnded({ failed: "spot: it failed." });
  expect(thrown(() => threads.sendAgain({ exchange: "x" }))).toEqual({
    type: WrongMessage,
    message: NOT_AGAIN,
  });
});

test("Given a command to send again that names no id, when the server takes it, then it refuses, naming what it sends again", () => {
  const { threads } = replyEnded({ failed: "spot: it failed." });
  expect(thrown(() => threads.sendAgain({}))).toEqual({ type: WrongMessage, message: NOT_AGAIN });
});

test("Given a reply sent again, when the session doesn't take it, then it stays in its thread, failed with why", () => {
  const { threads } = replyEnded({ failed: "spot: it failed." });
  threads.sendAgain({ exchange: "r1" });
  threads.withdraw("r1", "spot: Claude Code didn't take the reply");
  expect(threads.all()[0]?.exchanges[1]).toEqual({
    id: "r1",
    comment: "Change it.",
    failed: "spot: Claude Code didn't take the reply",
  });
});

test("Given a reply sent again whose work then ended, when the same id is withdrawn, then it leaves the thread, as it is sent again no longer", () => {
  const { threads } = replyEnded({ failed: "spot: it failed." });
  threads.sendAgain({ exchange: "r1" });
  threads.end("r1", { answer: "Done." });
  threads.withdraw("r1", "spot: Claude Code didn't take the reply");
  expect(threads.all()[0]?.exchanges.map((exchange) => exchange.id)).toEqual(["t1"]);
});

test("Given a thread whose comment was answered and whose reply runs, when its work is asked for, then it gives the reply's id alone", () => {
  const { threads } = openedTaken();
  threads.end("t1", { answer: "As it counts." });
  threads.take("r1", { command: "reply", params: { thread: "t1", comment: "And?" } });
  threads.advance("r1", "running");
  expect(threads.working("t1")).toEqual(["r1"]);
});

test.each([
  ["taken", undefined],
  ["waiting", "waiting" as const],
])(
  "Given a thread whose comment stands %s, when its work is asked for, then it gives none",
  (_, progress) => {
    const { threads } = openedTaken();
    if (progress !== undefined) threads.advance("t1", progress);
    expect(threads.working("t1")).toEqual([]);
  },
);

test("Given no thread of the id, when its work is asked for, then it gives undefined", () => {
  const { threads } = openedTaken();
  expect(threads.working("x")).toBeUndefined();
});

test("Given a thread with an ended permission request and two open, when its open ones are asked for, then it gives the open ones in the order made", () => {
  const { threads } = running();
  threads.requestPermission("c1", BASH);
  threads.requestPermission("c1", EDIT);
  threads.requestPermission("c1", { ...BASH, request: "p3" });
  threads.endPermission("c1", "p1", "allow");
  expect(threads.openPermissions("c1")).toEqual([
    { id: "c1", request: "p2" },
    { id: "c1", request: "p3" },
  ]);
});

test("Given no thread of the id, when its open permission requests are asked for, then it gives none", () => {
  const { threads } = threadsOf();
  expect(threads.openPermissions("x")).toEqual([]);
});
