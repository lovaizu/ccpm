import { expect, test } from "bun:test";
import { reportText, taskText } from "../../../../../plugins/spot/hooks/commands";
import { eventOf, nextOf, settle, type Engine } from "./engine";
import { changeRunning, handingOn, postedTo, pull, started, up } from "./mod";

// The comment of the record whose turn hands its work on, and the change of the record, by their
// commands' ids.
const COMMENT = "a13adb8c-d358-43a8-af36-8b7c5037746a";
const CHANGE = "86687345-1ea2-45c0-9f33-d5d7cb3a07f5";
const COMMENT_PROMPT = `A comment from spot on README.md, line 4 (${COMMENT}):\n\nPlease hand this question to one subagent with the Agent tool, run_in_background true, and end your turn at once with one sentence saying so: what might be counted here?`;
// The subagent that the main loop of the record started, and one more.
const FIRST = "a886c21a08b363afd";
const SECOND = "a0f1e2d3c4b5a6978";
const SPAWN = eventOf("agent.spawn, the main loop's");
const REPORT = eventOf("agent.report, the subagent").text;
const GIVEN = { consumed: "spot gives the report to the session in a turn of its own" };

function naming(description: string): unknown {
  return eventOf("agent.spawn, the main loop's", { description });
}

async function spawn(engine: Engine, e: unknown, agentId = FIRST): Promise<unknown[]> {
  const given: unknown[] = [];
  const spawned = await engine.raise("agent.spawn", e, (passed) => {
    given.push(passed);
    return { ...nextOf("agent.spawn"), agentId };
  });
  return [spawned, given];
}

async function reportOf(engine: Engine, agentId: string): Promise<unknown[]> {
  const delivered: unknown[] = [];
  const result = await engine.raise(
    "agent.report",
    eventOf("agent.report, the subagent", { agentId }),
    (e) => {
      delivered.push(e);
      return nextOf("agent.report");
    },
  );
  await settle();
  return [result, delivered];
}

async function turnEnds(engine: Engine, name: Parameters<typeof eventOf>[0]): Promise<void> {
  await engine.raise("turn.complete", eventOf(name));
  await settle();
}

test("Given a comment whose turn ended and another comment's turn running, when that turn's Agent call names the first comment, then its subagent runs in the background, the server hears that the first comment's work runs again, the running turn's text goes to its own thread as its answer, and the report goes to the session as the first comment's", async () => {
  const engine = await started();
  await up(engine);
  await handingOn(engine);
  await turnEnds(engine, "turn.complete, a comment of spot's handed to a subagent");
  await changeRunning(engine);
  const [, given] = await spawn(engine, naming(`(${COMMENT}) What counts`));
  await turnEnds(engine, "turn.complete, a change of spot's");
  const reported = await reportOf(engine, FIRST);
  engine.answer("prompt.submit", "prompt.submit, taken");
  await pull(engine, "http.fetch, the commands, none");
  expect([
    given,
    postedTo(engine, "/resumes"),
    postedTo(engine, "/handoffs"),
    postedTo(engine, "/answers"),
    reported,
    engine.argsOf("prompt.submit").at(-1),
  ]).toEqual([
    [
      {
        ...SPAWN,
        description: `(${COMMENT}) What counts`,
        prompt: taskText(SPAWN.prompt),
        background: true,
      },
    ],
    [{ id: COMMENT }],
    [],
    [
      {
        id: COMMENT,
        answer: eventOf("turn.complete, a comment of spot's handed to a subagent").answer,
      },
      { id: CHANGE, answer: eventOf("turn.complete, a change of spot's").answer },
    ],
    [GIVEN, []],
    [{ text: reportText(COMMENT, COMMENT_PROMPT, REPORT) }],
  ]);
});

test("Given a comment's turn running, when two Agent calls of that turn name the comment, then both start in the background, the server hears of no work that runs again, and each report goes to the session as the comment's", async () => {
  const engine = await started();
  await up(engine);
  await handingOn(engine);
  const first = naming(`(${COMMENT}) Read README.md`);
  const second = naming(`(${COMMENT}) Read calc.py`);
  const spawned = [await spawn(engine, first, FIRST), await spawn(engine, second, SECOND)];
  await turnEnds(engine, "turn.complete, a comment of spot's handed to a subagent");
  const reported = [await reportOf(engine, FIRST), await reportOf(engine, SECOND)];
  expect([spawned, postedTo(engine, "/resumes"), reported]).toEqual([
    [
      [
        { ...nextOf("agent.spawn"), agentId: FIRST },
        [{ ...(first as object), prompt: taskText(SPAWN.prompt), background: true }],
      ],
      [
        { ...nextOf("agent.spawn"), agentId: SECOND },
        [{ ...(second as object), prompt: taskText(SPAWN.prompt), background: true }],
      ],
    ],
    [],
    [
      [GIVEN, []],
      [GIVEN, []],
    ],
  ]);
});

test("Given a comment's turn running, when its Agent call names no comment of the page, then the call passes as it came, the turn's text goes to the comment's thread as its answer, and the report goes on to the main loop as it came", async () => {
  const engine = await started();
  await up(engine);
  await handingOn(engine);
  const [, given] = await spawn(engine, SPAWN);
  await turnEnds(engine, "turn.complete, a comment of spot's handed to a subagent");
  const reported = await reportOf(engine, FIRST);
  expect([given, postedTo(engine, "/handoffs"), postedTo(engine, "/answers"), reported]).toEqual([
    [SPAWN],
    [],
    [
      {
        id: COMMENT,
        answer: eventOf("turn.complete, a comment of spot's handed to a subagent").answer,
      },
    ],
    [nextOf("agent.report"), [eventOf("agent.report, the subagent", { agentId: FIRST })]],
  ]);
});

test("Given a comment's turn running, when its Agent call starts with an id that no prompt of the page has, then the call passes as it came", async () => {
  const engine = await started();
  await up(engine);
  await handingOn(engine);
  const unknown = naming("(00000000-0000-4000-8000-000000000000) What counts");
  expect((await spawn(engine, unknown))[1]).toEqual([unknown]);
});

test("Given a comment's turn running, when its Agent call names the comment's id after the start of its description, then the call passes as it came", async () => {
  const engine = await started();
  await up(engine);
  await handingOn(engine);
  const later = naming(`What counts (${COMMENT})`);
  expect((await spawn(engine, later))[1]).toEqual([later]);
});
