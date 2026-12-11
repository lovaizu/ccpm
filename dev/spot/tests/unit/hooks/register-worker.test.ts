import { expect, test } from "bun:test";
import { eventOf, nextOf, resultOf, settle, type Engine } from "./engine";
import {
  chooseModel,
  COMMENT,
  commentWorking,
  postedTo,
  pull,
  pullCommands,
  started,
  up,
  WORKER,
} from "./mod";

const PROMPT = "A comment from spot's page on README.md, line 3:\n\nWhy does this line say 41?";
const NOTE = eventOf("agent.report, a worker").text;
const CONSUMED = { consumed: "spot took the worker's report for the page and the session" };
// Another comment on the file of the record's comment, one on another file, and a reply to the
// record's comment, as the server hands each to the mod.
const NEXT = "5b0c1e7e-1f6a-4a3f-9d3e-2c1b0a9f8e7d";
const NEXT_COMMENT = {
  id: NEXT,
  command: "comment",
  params: { path: "README.md", start: 5, end: 5, comment: "And this one?" },
};
const ON_CALC = "0d7f3c2a-8b9e-4f1d-a6c5-3e2b1a0f9d8c";
const CALC_COMMENT = {
  id: ON_CALC,
  command: "comment",
  params: { path: "calc.py", comment: "Make add add." },
};
const REPLY = "97fc6cf3-7eac-4c5a-98f1-7502488fba67";
const REPLY_TO_COMMENT = {
  id: REPLY,
  command: "reply",
  params: { path: "README.md", start: 3, end: 3, thread: COMMENT, comment: "Make it 42." },
};
const REPLIED = { to: { agentId: WORKER }, text: "The user's reply in the thread:\n\nMake it 42." };
// A worker of the engine's own that spot never started.
const OTHERS = eventOf("agent.report, the subagent");

// The worker reports, its note reaching the session; the hook has returned once this settles.
async function reports(engine: Engine): Promise<unknown> {
  engine.answer("session.append", "session.append, a note");
  const reported = await engine.raise("agent.report", eventOf("agent.report, a worker"));
  await settle();
  return reported;
}

// The record's comment's worker reported, and took a reply to its thread.
async function replyTaken(): Promise<Engine> {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  await reports(engine);
  engine.answer("session.send", "session.send, delivered to a worker that ended");
  await pullCommands(engine, [REPLY_TO_COMMENT]);
  return engine;
}

async function afterTheHook(engine: Engine): Promise<void> {
  engine.elapse();
  await settle();
}

async function threadSays(engine: Engine, input: Record<string, unknown>): Promise<unknown> {
  const { text: _, ...call } = eventOf("tool.run, thread of a worker");
  return engine.raise("tool.call mcp__spot__thread", { ...call, ...input });
}

test("Given no model chosen on the page, when a comment comes, then a worker starts as spot's agent with the comment and its place as its prompt, in the session's model, the page hears the comment was taken, and it stands doing", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  expect([
    engine.argsOf("agent.spawn"),
    postedTo(engine, "/results"),
    postedTo(engine, "/states"),
  ]).toEqual([
    [[{ subagentType: "spot:worker", prompt: PROMPT, description: "spot's comment on README.md" }]],
    [{ id: COMMENT, result: { taken: true } }],
    [{ id: COMMENT, state: "doing" }],
  ]);
});

test("Given Opus chosen on the page as the workers' model, when a comment comes, then its worker starts in Opus", async () => {
  const engine = await started();
  await up(engine);
  chooseModel(engine, { model: "opus" });
  engine.answer("agent.spawn", "agent.spawn, a worker started");
  await pull(engine, "http.fetch, the commands, a comment");
  expect(engine.argsOf("agent.spawn")).toEqual([
    [
      {
        subagentType: "spot:worker",
        prompt: PROMPT,
        description: "spot's comment on README.md",
        model: "opus",
      },
    ],
  ]);
});

test("Given a comment's worker at work on a file, when another comment on that file comes, then it's taken and waits, with no worker of its own yet", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  await pullCommands(engine, [NEXT_COMMENT]);
  expect([
    engine.argsOf("agent.spawn").length,
    postedTo(engine, "/results").at(-1),
    postedTo(engine, "/states"),
  ]).toEqual([1, { id: NEXT, result: { taken: true } }, [{ id: COMMENT, state: "doing" }]]);
});

test("Given a comment's worker at work on a file, when a comment on another file comes, then its worker starts at once", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  chooseModel(engine);
  engine.answer("agent.spawn", "agent.spawn, a worker started");
  await pullCommands(engine, [CALC_COMMENT]);
  expect([engine.argsOf("agent.spawn").at(-1), postedTo(engine, "/states").at(-1)]).toEqual([
    [
      {
        subagentType: "spot:worker",
        prompt: "A comment from spot's page on calc.py:\n\nMake add add.",
        description: "spot's comment on calc.py",
      },
    ],
    { id: ON_CALC, state: "doing" },
  ]);
});

test("Given a comment's worker at work on no file, when another comment on no file comes, then its worker starts at once, as each is a thread of its own", async () => {
  const engine = await started();
  await up(engine);
  chooseModel(engine);
  chooseModel(engine);
  engine.always("agent.spawn", "agent.spawn, a worker started");
  await pullCommands(engine, [
    { id: COMMENT, command: "comment", params: { comment: "Where to start?" } },
    { id: NEXT, command: "comment", params: { comment: "What runs the tests?" } },
  ]);
  expect([engine.argsOf("agent.spawn"), postedTo(engine, "/states")]).toEqual([
    [
      [
        {
          subagentType: "spot:worker",
          prompt: "A comment from spot's page:\n\nWhere to start?",
          description: "spot's comment on no file",
        },
      ],
      [
        {
          subagentType: "spot:worker",
          prompt: "A comment from spot's page:\n\nWhat runs the tests?",
          description: "spot's comment on no file",
        },
      ],
    ],
    [
      { id: COMMENT, state: "doing" },
      { id: NEXT, state: "doing" },
    ],
  ]);
});

test("Given a worker's turn, when it starts and ends, then the page's header still shows Claude Code idle", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  const before = postedTo(engine, "/session").length;
  await engine.raise("turn.start", eventOf("turn.start, the subagent", { agentId: WORKER }));
  await engine.raise("turn.complete", eventOf("turn.complete, the subagent", { agentId: WORKER }));
  await settle();
  expect(postedTo(engine, "/session").length).toBe(before);
});

test("Given the server can't take a post, when the mod tells where a comment stands, then the user is told what didn't reach the page", async () => {
  const engine = await started();
  await up(engine);
  engine.answer("http.fetch /states", "http.fetch, a socket that isn't there");
  await commentWorking(engine);
  expect(engine.argsOf("ui.toast")).toEqual([
    [
      "spot: where a comment stands didn't reach the page: HooksError: spot: $.http.fetch(http://spot/commands) over /nonexistent/spot.sock failed: ENOENT: ENOENT: Was there a typo in the url or port?",
    ],
  ]);
});

test("Given a comment's worker at work, when it reports, then the comment stands done, its handover note goes to the main loop as it stands with no turn, and the report goes nowhere else", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  const reported = await reports(engine);
  expect([reported, postedTo(engine, "/states").at(-1), engine.argsOf("session.append")]).toEqual([
    CONSUMED,
    { id: COMMENT, state: "done" },
    [[{ message: { type: "user", content: [{ type: "text", text: NOTE }] } }]],
  ]);
});

test("Given a worker whose last message is spaces alone, when it reports, then the comment stands done and the main loop gets no note", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  await engine.raise("agent.report", eventOf("agent.report, a worker", { text: " \n" }));
  await settle();
  expect([postedTo(engine, "/states").at(-1), engine.argsOf("session.append")]).toEqual([
    { id: COMMENT, state: "done" },
    [],
  ]);
});

test("Given a plugin that refuses the note, when a worker reports, then the user is told the note didn't reach the session, and why", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  engine.answerWith("session.append", "session.append, a note", { deny: "notes are off" });
  await engine.raise("agent.report", eventOf("agent.report, a worker"));
  await settle();
  expect(engine.argsOf("ui.toast")).toEqual([
    ["spot: a worker's handover note didn't reach the session: notes are off"],
  ]);
});

test("Given a comment's worker at work, when it fails, then its thread shows it failed and the main loop gets no note", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  await engine.raise("agent.report", eventOf("agent.report, a worker", { status: "failed" }));
  await settle();
  expect([postedTo(engine, "/endings"), engine.argsOf("session.append")]).toEqual([
    [{ id: COMMENT, failed: "spot: the worker that worked on it failed." }],
    [],
  ]);
});

test("Given a subagent that spot didn't start, when it reports, then the report goes on as it came", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  const passed: unknown[] = [];
  await engine.raise("agent.report", OTHERS, (e) => {
    passed.push(e);
    return nextOf("agent.report");
  });
  expect([passed, postedTo(engine, "/states").length]).toEqual([[OTHERS], 1]);
});

test("Given a comment waiting behind one on its file, when the worker before it reports, then its worker starts only once the hook has returned", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  await pullCommands(engine, [NEXT_COMMENT]);
  await reports(engine);
  const before = engine.argsOf("agent.spawn").length;
  chooseModel(engine);
  engine.answer("agent.spawn", "agent.spawn, a worker started");
  await afterTheHook(engine);
  expect([before, engine.argsOf("agent.spawn").at(-1), postedTo(engine, "/states").at(-1)]).toEqual(
    [
      1,
      [
        {
          subagentType: "spot:worker",
          prompt: "A comment from spot's page on README.md, line 5:\n\nAnd this one?",
          description: "spot's comment on README.md",
        },
      ],
      { id: NEXT, state: "doing" },
    ],
  );
});

test("Given a comment waiting behind one on its file and the server stopped since, when the worker before it reports, then its worker starts in the session's model", async () => {
  const engine = await started();
  await up(engine, "process.spawn, the server ready, then stopped from outside");
  await commentWorking(engine);
  await pullCommands(engine, [NEXT_COMMENT]);
  engine.stopProcesses();
  await settle();
  await reports(engine);
  engine.answer("agent.spawn", "agent.spawn, a worker started");
  await afterTheHook(engine);
  expect([
    engine.argsOf("agent.spawn").at(-1),
    engine.argsOf("http.fetch").filter(([url]) => url === "http://spot/model").length,
  ]).toEqual([
    [
      {
        subagentType: "spot:worker",
        prompt: "A comment from spot's page on README.md, line 5:\n\nAnd this one?",
        description: "spot's comment on README.md",
      },
    ],
    1,
  ]);
});

test("Given an agent that Claude Code refuses to start, when a comment comes, then its thread shows it failed with the engine's words, and the comment waiting behind it starts", async () => {
  const engine = await started();
  await up(engine);
  chooseModel(engine);
  chooseModel(engine);
  engine.answer("agent.spawn", "agent.spawn, no such agent", "agent.spawn, a worker started");
  await pullCommands(engine, [
    { id: COMMENT, command: "comment", params: { path: "README.md", comment: "Why?" } },
    NEXT_COMMENT,
  ]);
  expect([postedTo(engine, "/endings"), postedTo(engine, "/states")]).toEqual([
    [
      {
        id: COMMENT,
        failed: `spot: the worker didn't start: ${resultOf("agent.spawn, no such agent").deny}`,
      },
    ],
    [{ id: NEXT, state: "doing" }],
  ]);
});

test("Given the server that can't tell the workers' model, when a comment comes, then its thread shows it failed with the engine's words, and no worker starts", async () => {
  const engine = await started();
  await up(engine);
  engine.answer("http.fetch /model", "http.fetch, a socket that isn't there");
  await pull(engine, "http.fetch, the commands, a comment");
  expect([postedTo(engine, "/endings"), engine.argsOf("agent.spawn")]).toEqual([
    [
      {
        id: COMMENT,
        failed:
          "spot: HooksError: spot: $.http.fetch(http://spot/commands) over /nonexistent/spot.sock failed: ENOENT: ENOENT: Was there a typo in the url or port?",
      },
    ],
    [],
  ]);
});

test("Given a comment with no words, when it comes, then the page hears it was refused, naming the comment, and no worker starts", async () => {
  const engine = await started();
  await up(engine);
  await pullCommands(engine, [
    { id: COMMENT, command: "comment", params: { path: "README.md", comment: " " } },
  ]);
  expect([postedTo(engine, "/results"), engine.argsOf("agent.spawn")]).toEqual([
    [
      {
        id: COMMENT,
        result: {
          error:
            'spot: comment failed: Error: a comment\'s "comment" must be the text that the user wrote',
        },
      },
    ],
    [],
  ]);
});

test("Given a comment's worker that reported, when a reply to its thread comes, then the reply goes to that worker by a message of the user's words, and it stands doing", async () => {
  const engine = await replyTaken();
  expect([engine.argsOf("session.send"), postedTo(engine, "/states").at(-1)]).toEqual([
    [[REPLIED]],
    { id: REPLY, state: "doing" },
  ]);
});

test("Given a comment's worker at work, when a reply to its thread comes, then it waits, and goes to the worker once the worker has reported and the hook has returned", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  await pullCommands(engine, [REPLY_TO_COMMENT]);
  await reports(engine);
  const before = engine.argsOf("session.send").length;
  engine.answer("session.send", "session.send, delivered to a worker that ended");
  await afterTheHook(engine);
  expect([before, engine.argsOf("session.send")]).toEqual([0, [[REPLIED]]]);
});

test("Given a reply that its thread's worker took, when the worker reports again, then the reply stands done and its note goes to the main loop", async () => {
  const engine = await replyTaken();
  await reports(engine);
  expect([postedTo(engine, "/states").at(-1), engine.argsOf("session.append").length]).toEqual([
    { id: REPLY, state: "done" },
    2,
  ]);
});

test("Given a thread whose worker didn't start in this session, when a reply to it comes, then its thread shows it failed, saying to send it as a new comment", async () => {
  const engine = await started();
  await up(engine);
  await pullCommands(engine, [REPLY_TO_COMMENT]);
  expect([postedTo(engine, "/endings"), engine.argsOf("session.send")]).toEqual([
    [
      {
        id: REPLY,
        failed:
          "spot: no worker took this thread in this session, so none goes on with what it found. Send the reply as a new comment.",
      },
    ],
    [],
  ]);
});

test("Given a worker that the session can't reach, when a reply to its thread comes, then its thread shows it failed with the session's words", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  await reports(engine);
  engine.answer("session.send", "session.send, to no agent");
  await pullCommands(engine, [REPLY_TO_COMMENT]);
  expect(postedTo(engine, "/endings")).toEqual([
    {
      id: REPLY,
      failed: `spot: the thread's worker didn't take the reply: ${resultOf("session.send, to no agent").reason}`,
    },
  ]);
});

test("Given a comment's worker at work, when it writes words to its thread, then they go to the comment's thread with no permission asked, and the tool says so", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  const written = await engine.raise(
    "tool.call mcp__spot__thread",
    eventOf("tool.run, thread of a worker"),
  );
  expect([written, postedTo(engine, "/messages")]).toEqual([
    { result: "It's in the thread." },
    [{ id: COMMENT, text: "Got it: Say hello." }],
  ]);
});

test("Given a comment's worker at work, when it writes a card to its thread, then the card goes to the comment's thread", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  const question = {
    question: "Which number?",
    header: "Number",
    options: [
      { label: "42", description: "As the tests say." },
      { label: "41", description: "As it reads now." },
    ],
    multiSelect: false,
    recommended: "42",
  };
  await threadSays(engine, { questions: [question] });
  expect(postedTo(engine, "/messages")).toEqual([{ id: COMMENT, questions: [question] }]);
});

test("Given a reply that its thread's worker took, when the worker writes to its thread, then the words go under the reply", async () => {
  const engine = await replyTaken();
  await threadSays(engine, { text: "It says 42 now." });
  expect(postedTo(engine, "/messages")).toEqual([{ id: REPLY, text: "It says 42 now." }]);
});

test("Given a worker that writes neither words nor a card, when it calls the tool, then the tool refuses, naming what it takes, and nothing goes to the thread", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  expect([await threadSays(engine, {}), postedTo(engine, "/messages")]).toEqual([
    {
      deny: 'spot: the thread takes one of "text", your words, or "questions", a card for the user to pick from',
    },
    [],
  ]);
});

test("Given the main loop, which works on no comment, when it calls the tool, then the tool refuses, and nothing goes to a thread", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  const { agentId: _, ...ofMainLoop } = eventOf("tool.run, thread of a worker");
  expect([
    await engine.raise("tool.call mcp__spot__thread", ofMainLoop),
    postedTo(engine, "/messages"),
  ]).toEqual([
    { deny: "spot: only a worker that spot started on a comment writes to a thread." },
    [],
  ]);
});

test("Given a worker that reported, when it calls the tool again, then the tool refuses, as it works on no comment", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  await reports(engine);
  expect(await threadSays(engine, { text: "One more thing." })).toEqual({
    deny: "spot: only a worker that spot started on a comment writes to a thread.",
  });
});
