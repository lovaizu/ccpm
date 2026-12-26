import { expect, test } from "bun:test";
import type { Thread } from "../../../../../plugins/spot/contract/thread";
import { eventOf, settle, type Engine } from "./engine";
import {
  chooseModel,
  COMMENT,
  COMMENT_PROMPT,
  commentWorking,
  NEXT,
  NEXT_COMMENT,
  postedTo,
  pull,
  pullCommands,
  resumeKept,
  started,
  toldMainLoop,
  up,
  WORKER,
} from "./mod";

const EARLIER: Thread = {
  id: "t0",
  path: "docs/guide.md",
  lines: { start: 8, end: 8 },
  exchanges: [
    {
      id: "t0",
      comment: "No comma before a list's last item.",
      state: "done",
      messages: [{ id: "m0", text: "Removed it." }],
    },
  ],
  resolved: true,
};

const EARLIER_WORDS = `<thread>
On docs/guide.md, line 8, resolved.

<user>
No comma before a list's last item.
</user>

<worker>
Removed it.
</worker>
</thread>`;

const OWN: Thread = {
  id: COMMENT,
  path: "README.md",
  lines: { start: 3, end: 3 },
  exchanges: [{ id: COMMENT, comment: "Why does this line say 41?", state: "waiting" }],
};

const REPLY = "97fc6cf3-7eac-4c5a-98f1-7502488fba67";
const REPLY_TO_COMMENT = {
  id: REPLY,
  command: "reply",
  params: { path: "README.md", start: 3, end: 3, thread: COMMENT, comment: "Make it 42." },
};

function reviewIs(engine: Engine, threads: Thread[]): void {
  engine.answerWith("http.fetch /review", "http.fetch, the commands, none", {
    text: JSON.stringify(threads),
  });
}

function spawnedPrompts(engine: Engine): unknown[] {
  return engine.argsOf("agent.spawn").map(([spawned]) => Object(spawned).prompt);
}

async function reports(engine: Engine): Promise<void> {
  await engine.raise("agent.report", eventOf("agent.report, a worker"));
  await settle();
}

async function afterTheHook(engine: Engine): Promise<void> {
  engine.elapse();
  await settle();
}

test("Given a comment from the page, when the mod takes it, then the main loop is told it with its file and lines, before its worker starts", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  const order = engine.calls
    .map(({ call }) => call)
    .filter((call) => call === "session.append" || call === "agent.spawn");
  expect([toldMainLoop(engine), order]).toEqual([
    [COMMENT_PROMPT],
    ["session.append", "agent.spawn"],
  ]);
});

test("Given a comment's worker that reported, when a reply to its thread comes, then the main loop is told the reply with its thread's file and lines", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  await reports(engine);
  engine.answer("session.send", "session.send, delivered to a worker that ended");
  await pullCommands(engine, [REPLY_TO_COMMENT]);
  expect(toldMainLoop(engine).at(-1)).toBe(
    "The user's reply on spot's page, in the thread on README.md, line 3:\n\nMake it 42.",
  );
});

test("Given a plugin that refuses what the mod adds to the main loop, when a comment comes, then the user is told the comment didn't reach the session, and its worker still starts", async () => {
  const engine = await started();
  await up(engine);
  engine.answerWith("session.append", "session.append, a note", { deny: "notes are off" });
  await commentWorking(engine);
  expect([engine.argsOf("ui.toast"), engine.argsOf("agent.spawn").length]).toEqual([
    [["spot: a comment or reply of the page didn't reach the session: notes are off"]],
    1,
  ]);
});

test("Given a comment's worker at work, when it writes to its thread, then the main loop is told its words with the thread's file and lines", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  await engine.raise("tool.call mcp__spot__thread", eventOf("tool.run, thread of a worker"));
  expect(toldMainLoop(engine).at(-1)).toBe(
    "spot's worker wrote in the thread on README.md, line 3:\n\nGot it: Say hello.",
  );
});

test("Given a review that holds a resolved thread, when a comment comes, then its worker starts with that thread's talk before the comment", async () => {
  const engine = await started();
  await up(engine);
  reviewIs(engine, [EARLIER, OWN]);
  await commentWorking(engine);
  expect(spawnedPrompts(engine)).toEqual([
    `What was said on spot's page before this comment, each thread in the order it opened, its talk in the order said:\n\n<review>\n${EARLIER_WORDS}\n</review>\n\n${COMMENT_PROMPT}`,
  ]);
});

test("Given a comment waiting behind one on its file, when feedback is given meanwhile and the worker before reports, then the waiting comment's worker starts with the review as it stands then", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  await pullCommands(engine, [NEXT_COMMENT]);
  await reports(engine);
  chooseModel(engine);
  reviewIs(engine, [EARLIER]);
  engine.answer("agent.spawn", "agent.spawn, a worker started");
  await afterTheHook(engine);
  expect(spawnedPrompts(engine).at(-1)).toBe(
    `What was said on spot's page before this comment, each thread in the order it opened, its talk in the order said:\n\n<review>\n${EARLIER_WORDS}\n</review>\n\nA comment from spot's page on README.md, line 5:\n\nAnd this one?`,
  );
});

async function down(engine: Engine): Promise<unknown> {
  engine.answer("http.fetch /stop", "http.fetch, a post to the server");
  engine.during("http.fetch /stop", () => engine.stopProcesses());
  const result = await engine.raise("tool.run mcp__spot__stop", eventOf("tool.run, stop"));
  await settle();
  return result;
}

test("Given a comment waiting behind one on its file and feedback given meanwhile, when /spot:dn stops the server and the worker before reports, then the waiting comment's worker starts with the review as the server stopped", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  await pullCommands(engine, [NEXT_COMMENT]);
  reviewIs(engine, [EARLIER]);
  await down(engine);
  await reports(engine);
  engine.answer("agent.spawn", "agent.spawn, a worker started");
  await afterTheHook(engine);
  expect(spawnedPrompts(engine).at(-1)).toBe(
    `What was said on spot's page before this comment, each thread in the order it opened, its talk in the order said:\n\n<review>\n${EARLIER_WORDS}\n</review>\n\nA comment from spot's page on README.md, line 5:\n\nAnd this one?`,
  );
});

test("Given the server whose review can't be read, when /spot:dn stops it, then the server stops and the user is told that waiting work starts with the review that spot read earlier", async () => {
  const engine = await started();
  await up(engine);
  engine.answerWith("http.fetch /review", "http.fetch, the commands, none", { text: "{}" });
  expect([await down(engine), engine.argsOf("ui.toast")]).toEqual([
    {
      result:
        "spot's server stopped, and port 7612 is free. The next /spot:up goes on where you left off.",
    },
    [
      [
        "spot: the review wasn't read before the server stopped, so work that waits behind another work on its file starts with the review as spot read it earlier: threads must be a list of threads, not {}",
      ],
    ],
  ]);
});

test("Given a comment's worker that started with the review and reported, when a reply comes after feedback in another thread, then the worker gets that feedback alone before the reply", async () => {
  const engine = await started();
  await up(engine);
  reviewIs(engine, [EARLIER, OWN]);
  await commentWorking(engine);
  await reports(engine);
  const later: Thread = {
    ...EARLIER,
    exchanges: [
      ...EARLIER.exchanges,
      { id: "r0", comment: "Nor before 'and' in a title.", state: "done" },
    ],
  };
  reviewIs(engine, [later, OWN]);
  engine.answer("session.send", "session.send, delivered to a worker that ended");
  await pullCommands(engine, [REPLY_TO_COMMENT]);
  expect(engine.argsOf("session.send")).toEqual([
    [
      {
        to: { agentId: WORKER },
        text: "What was said in spot's page's other threads since you last heard from the page:\n\n<review>\n<thread>\nOn docs/guide.md, line 8, resolved.\n\n<user>\nNor before 'and' in a title.\n</user>\n</thread>\n</review>\n\nThe user's reply in the thread:\n\nMake it 42.",
      },
    ],
  ]);
});

const LATER: Thread = {
  ...EARLIER,
  exchanges: [
    ...EARLIER.exchanges,
    { id: "r0", comment: "Nor before 'and' in a title.", state: "done" },
  ],
};

const REPLIED_WITH_NEWS = {
  to: { agentId: WORKER },
  text: "What was said in spot's page's other threads since you last heard from the page:\n\n<review>\n<thread>\nOn docs/guide.md, line 8, resolved.\n\n<user>\nNor before 'and' in a title.\n</user>\n</thread>\n</review>\n\nThe user's reply in the thread:\n\nMake it 42.",
};

/** A comment whose worker reported, after which another thread got feedback. */
async function newsAfterTheWorker(): Promise<Engine> {
  const engine = await started();
  await up(engine);
  reviewIs(engine, [EARLIER, OWN]);
  await commentWorking(engine);
  await reports(engine);
  return engine;
}

test("Given a reply that the worker didn't take, with another thread's feedback, when the next reply comes, then the worker is given that feedback again", async () => {
  const engine = await newsAfterTheWorker();
  reviewIs(engine, [LATER, OWN]);
  engine.answer("session.send", "session.send, to no agent");
  await pullCommands(engine, [REPLY_TO_COMMENT]);
  reviewIs(engine, [LATER, OWN]);
  engine.answer("session.send", "session.send, delivered to a worker that ended");
  await pullCommands(engine, [REPLY_TO_COMMENT]);
  expect(engine.argsOf("session.send")).toEqual([[REPLIED_WITH_NEWS], [REPLIED_WITH_NEWS]]);
});

test("Given a comment sent again whose new worker didn't start, with another thread's feedback, when a reply comes, then the thread's worker is given that feedback", async () => {
  const engine = await newsAfterTheWorker();
  reviewIs(engine, [LATER, OWN]);
  chooseModel(engine);
  engine.answer("agent.spawn", "agent.spawn, no such agent");
  await pull(engine, "http.fetch, the commands, a comment");
  reviewIs(engine, [LATER, OWN]);
  engine.answer("session.send", "session.send, delivered to a worker that ended");
  await pullCommands(engine, [REPLY_TO_COMMENT]);
  expect(engine.argsOf("session.send")).toEqual([[REPLIED_WITH_NEWS]]);
});

const REVIEW_TOLD = `What was said on spot's page in this working tree, each thread in the order it opened, its talk in the order said:\n\n<review>\n${EARLIER_WORDS}\n</review>`;

test("Given a review and no server as the session starts, when /spot:up starts the server, then the main loop is told the review", async () => {
  const engine = await started();
  await engine.raise("classic.SessionStart", eventOf("classic.SessionStart, the session started"));
  reviewIs(engine, [EARLIER]);
  await up(engine);
  expect(toldMainLoop(engine)).toEqual([REVIEW_TOLD]);
});

test("Given the review told as the server started, when /spot:dn and /spot:up run in the same conversation, then the main loop isn't told it again", async () => {
  const engine = await started();
  reviewIs(engine, [EARLIER]);
  await up(engine, "process.spawn, the server ready, then stopped from outside");
  engine.stopProcesses();
  await settle();
  reviewIs(engine, [EARLIER]);
  await up(engine);
  expect(toldMainLoop(engine)).toEqual([REVIEW_TOLD]);
});

test("Given the server running and a review, when the conversation is cleared, then the main loop is told the review", async () => {
  const engine = await started();
  await up(engine);
  reviewIs(engine, [EARLIER]);
  await engine.raise(
    "classic.SessionStart",
    eventOf("classic.SessionStart, the conversation cleared"),
  );
  await settle();
  expect(toldMainLoop(engine)).toEqual([REVIEW_TOLD]);
});

test("Given the server running and a review, when the conversation is compacted, then the main loop is told nothing, as it holds Claude Code's summary", async () => {
  const engine = await started();
  await up(engine);
  reviewIs(engine, [EARLIER]);
  await engine.raise(
    "classic.SessionStart",
    eventOf("classic.SessionStart, the conversation compacted"),
  );
  await settle();
  expect(toldMainLoop(engine)).toEqual([]);
});

test("Given a server kept as the session ended and a review, when claude --resume resumes it, then the server starts again and the main loop is told the review", async () => {
  const engine = await started();
  reviewIs(engine, [EARLIER]);
  await resumeKept(engine);
  expect(toldMainLoop(engine)).toEqual([REVIEW_TOLD]);
});

test("Given the server whose review can't be read, when the conversation is cleared, then the user is told what was said on the page didn't reach the session", async () => {
  const engine = await started();
  await up(engine);
  engine.answerWith("http.fetch /review", "http.fetch, the commands, none", { text: "{}" });
  await engine.raise(
    "classic.SessionStart",
    eventOf("classic.SessionStart, the conversation cleared"),
  );
  await settle();
  expect([engine.argsOf("ui.toast"), toldMainLoop(engine)]).toEqual([
    [
      [
        "spot: what was said on the page didn't reach the session: threads must be a list of threads, not {}",
      ],
    ],
    [],
  ]);
});

test("Given a comment just taken, when the page stops it while the main loop is told of it, then its thread shows it stopped and no worker starts on it", async () => {
  const engine = await started();
  await up(engine);
  chooseModel(engine);
  // The pull that brought the comment ends first, as the next pull comes a tick later.
  engine.during("session.append", async () => {
    await settle();
    await pullCommands(engine, [{ id: NEXT, command: "stop", params: { exchanges: [COMMENT] } }]);
  });
  await pull(engine, "http.fetch, the commands, a comment");
  // The stop's pull settles inside the append's, so the work goes on only once both have.
  await settle();
  await settle();
  expect([postedTo(engine, "/endings"), engine.argsOf("agent.spawn")]).toEqual([
    [{ id: COMMENT, stopped: true }],
    [],
  ]);
});
