import { expect, test } from "bun:test";
import { reportText } from "../../../../../plugins/spot/hooks/commands";
import { eventOf, nextOf, settle, type Engine } from "./engine";
import { handingOn, postedTo, pull, replyRunning, started, up } from "./mod";

// The comment of the record whose turn hands its work on, and the reply of the record, by their
// commands' ids.
const COMMENT = "a13adb8c-d358-43a8-af36-8b7c5037746a";
const REPLY = "97fc6cf3-7eac-4c5a-98f1-7502488fba67";
// The subagent that the main loop of the record started.
const FIRST = "a886c21a08b363afd";
const HANDING = eventOf("agent.spawn, the main loop's", {
  description: `(${COMMENT}) What counts`,
});
const REPORT = eventOf("agent.report, the subagent").text;
const GIVEN = { consumed: "spot gives the report to the session in a turn of its own" };
const RUNNING_NOTE = eventOf("tool.call, SendMessage of the main loop to a running subagent", {
  summary: `(${REPLY}) Count pears too`,
});
const WAKING_NOTE = eventOf("tool.call, SendMessage of the main loop to a subagent that reported", {
  summary: `(${REPLY}) Count pears too`,
});
// The engine resumes the subagent with the description of the Agent call that started it.
const WOKEN = eventOf("agent.spawn, a subagent woken by a message", {
  description: `(${COMMENT}) What counts`,
});

async function handedOn(engine: Engine): Promise<void> {
  await handingOn(engine);
  await engine.raise("agent.spawn", HANDING, () => nextOf("agent.spawn"));
  await turnEnds(engine, "turn.complete, a comment of spot's handed to a subagent");
}

async function turnEnds(engine: Engine, name: Parameters<typeof eventOf>[0]): Promise<void> {
  await engine.raise("turn.complete", eventOf(name));
  await settle();
}

async function reports(engine: Engine, status = "completed"): Promise<unknown> {
  const reported = await engine.raise(
    "agent.report",
    eventOf("agent.report, the subagent", { agentId: FIRST, status }),
    () => nextOf("agent.report"),
  );
  await settle();
  return reported;
}

// Has the report that waits go to the session in a turn of its own, which ends with its answer.
async function reportTurnEnds(engine: Engine): Promise<void> {
  engine.answer("prompt.submit", "prompt.submit, taken");
  await pull(engine, "http.fetch, the commands, none");
  await turnEnds(engine, "turn.complete, a comment of spot's handed to a subagent");
}

// Has the main loop's SendMessage `e` go on, waking the subagent with `woken` where it reported.
async function sends(engine: Engine, e: unknown, woken?: unknown): Promise<unknown[]> {
  const given: unknown[] = [];
  await engine.raise("tool.call SendMessage", e, async () => {
    if (woken !== undefined) {
      await engine.raise("agent.spawn", woken, (passed) => {
        given.push(passed);
        return nextOf("agent.spawn, a subagent woken by a message");
      });
    }
    return { result: {} };
  });
  await settle();
  return given;
}

function promptAt(engine: Engine, at: number): string {
  const [submitted] = engine.argsOf("prompt.submit").at(at) ?? [];
  return (submitted as { text: string }).text;
}

test("Given a comment's subagent that still runs and a reply's turn running, when the turn's message to the subagent names the reply, then the comment's work passes on, the turn's text goes to the reply's thread as its handoff, and the subagent's report goes to the session as the reply's", async () => {
  const engine = await started();
  await up(engine);
  await handedOn(engine);
  await replyRunning(engine);
  const prompt = promptAt(engine, -1);
  await sends(engine, RUNNING_NOTE);
  await turnEnds(engine, "turn.complete, a reply of spot's");
  const reported = await reports(engine);
  engine.answer("prompt.submit", "prompt.submit, taken");
  await pull(engine, "http.fetch, the commands, none");
  expect([
    postedTo(engine, "/passes"),
    postedTo(engine, "/resumes"),
    postedTo(engine, "/handoffs").at(-1),
    postedTo(engine, "/answers"),
    reported,
    engine.argsOf("prompt.submit").at(-1),
  ]).toEqual([
    [{ id: COMMENT }],
    [],
    { id: REPLY, handoff: eventOf("turn.complete, a reply of spot's").answer },
    [],
    GIVEN,
    [{ text: reportText(REPLY, prompt, REPORT) }],
  ]);
});

test("Given a comment's subagent that a reply's message reached while it ran, when the page stops the reply's work, then the mod stops the subagent by TaskStop, and its stop shows in the reply's thread", async () => {
  const engine = await started();
  await up(engine);
  await handedOn(engine);
  await replyRunning(engine);
  await sends(engine, RUNNING_NOTE);
  await turnEnds(engine, "turn.complete, a reply of spot's");
  engine.answer("agent.call", "agent.call, TaskStop of a background subagent");
  engine.answerWith("http.fetch /commands", "http.fetch, the commands, none", {
    text: JSON.stringify([{ id: REPLY, command: "stop", params: { exchanges: [REPLY] } }]),
  });
  engine.tick();
  await settle();
  await reports(engine, "stopped");
  expect([engine.argsOf("agent.call"), postedTo(engine, "/answers")]).toEqual([
    [[{ tool: "TaskStop", input: { task_id: FIRST } }]],
    [{ id: REPLY, interrupted: true }],
  ]);
});

test("Given a comment answered from its subagent's report and a reply's turn running, when the turn's message names the reply and wakes the subagent with the description that names the comment, then the wake runs as it came, nothing of the comment's changes, the turn's text goes to the reply's thread as its handoff, and the next report goes to the session as the reply's", async () => {
  const engine = await started();
  await up(engine);
  await handedOn(engine);
  await reports(engine);
  await reportTurnEnds(engine);
  await replyRunning(engine);
  const prompt = promptAt(engine, -1);
  const given = await sends(engine, WAKING_NOTE, WOKEN);
  await turnEnds(engine, "turn.complete, a reply of spot's");
  const reported = await reports(engine);
  engine.answer("prompt.submit", "prompt.submit, taken");
  await pull(engine, "http.fetch, the commands, none");
  expect([
    given,
    postedTo(engine, "/passes"),
    postedTo(engine, "/resumes"),
    postedTo(engine, "/handoffs").at(-1),
    reported,
    engine.argsOf("prompt.submit").at(-1),
  ]).toEqual([
    [WOKEN],
    [],
    [],
    { id: REPLY, handoff: eventOf("turn.complete, a reply of spot's").answer },
    GIVEN,
    [{ text: reportText(REPLY, prompt, REPORT) }],
  ]);
});

test("Given a comment answered from its subagent's report, when a message that names no prompt of the page wakes the subagent, then the server hears that the comment's work runs again, and the next report goes to the session as the comment's", async () => {
  const engine = await started();
  await up(engine);
  await handedOn(engine);
  await reports(engine);
  await reportTurnEnds(engine);
  await sends(
    engine,
    eventOf("tool.call, SendMessage of the main loop to a subagent that reported"),
    WOKEN,
  );
  await reports(engine);
  engine.answer("prompt.submit", "prompt.submit, taken");
  await pull(engine, "http.fetch, the commands, none");
  expect([postedTo(engine, "/resumes"), engine.argsOf("prompt.submit").at(-1)]).toEqual([
    [{ id: COMMENT }],
    [{ text: reportText(COMMENT, promptAt(engine, 0), REPORT) }],
  ]);
});

test("Given a comment's subagent that still runs, when the comment's own turn sends it a message that names the comment, then nothing passes on", async () => {
  const engine = await started();
  await up(engine);
  await handingOn(engine);
  await engine.raise("agent.spawn", HANDING, () => nextOf("agent.spawn"));
  await sends(
    engine,
    eventOf("tool.call, SendMessage of the main loop to a running subagent", {
      summary: `(${COMMENT}) One more thing`,
    }),
  );
  expect([postedTo(engine, "/passes"), postedTo(engine, "/resumes")]).toEqual([[], []]);
});

test("Given a subagent of no prompt of the page, when a message that names a reply wakes it, then the message and the wake pass as they came, and its report goes on to the main loop as it came", async () => {
  const engine = await started();
  await up(engine);
  await replyRunning(engine);
  const given = await sends(engine, WAKING_NOTE, WOKEN);
  const reported = await reports(engine);
  expect([given, postedTo(engine, "/passes"), postedTo(engine, "/resumes"), reported]).toEqual([
    [WOKEN],
    [],
    [],
    nextOf("agent.report"),
  ]);
});

test("Given a comment's subagent that still runs and a reply's turn running, when the turn's message to the subagent has no summary, then nothing passes on, and the subagent's report goes to the session as the comment's", async () => {
  const engine = await started();
  await up(engine);
  await handedOn(engine);
  await replyRunning(engine);
  const { summary: _, ...unsummed } = RUNNING_NOTE;
  await sends(engine, unsummed);
  await turnEnds(engine, "turn.complete, a reply of spot's");
  await reports(engine);
  engine.answer("prompt.submit", "prompt.submit, taken");
  await pull(engine, "http.fetch, the commands, none");
  expect([postedTo(engine, "/passes"), engine.argsOf("prompt.submit").at(-1)]).toEqual([
    [],
    [{ text: reportText(COMMENT, promptAt(engine, 0), REPORT) }],
  ]);
});
