import { expect, test } from "bun:test";
import { eventOf, nextOf, settle, type Engine } from "./engine";
import { changeRunning, handingOn, postedTo, started, up } from "./mod";

// The comment of the record whose turn hands its work on, and the change of the record, by their
// commands' ids.
const COMMENT = "a13adb8c-d358-43a8-af36-8b7c5037746a";
const CHANGE = "86687345-1ea2-45c0-9f33-d5d7cb3a07f5";
const HANDED = "turn.complete, a comment of spot's handed to a subagent";
const WAITS = "That waits for the change to calc.py.";
const SHOWN = {
  result:
    "spot's page shows the comment or reply waiting its turn, until an Agent call names its id.",
};

function wait(engine: Engine, id: string): Promise<unknown> {
  return engine.raise(
    "tool.run mcp__spot__wait",
    eventOf("tool.run, start", { tool: "mcp__spot__wait", id }),
  );
}

async function turnEnds(engine: Engine, more: Record<string, unknown>): Promise<void> {
  await engine.raise("turn.complete", eventOf(HANDED, more));
  await settle();
}

test("Given a comment's turn running, when the turn calls wait with the comment's id and ends with an answer, then the server hears the answer as its handoff and that it waits its turn, and of no answer", async () => {
  const engine = await started();
  await up(engine);
  await handingOn(engine);
  const waited = await wait(engine, COMMENT);
  await turnEnds(engine, { answer: WAITS });
  expect([
    waited,
    postedTo(engine, "/handoffs"),
    postedTo(engine, "/defers"),
    postedTo(engine, "/answers"),
  ]).toEqual([SHOWN, [{ id: COMMENT, handoff: WAITS }], [{ id: COMMENT }], []]);
});

test("Given a comment's turn running that called wait with the comment's id, when the turn ends with no text, then the server hears that it waits its turn, and of no handoff", async () => {
  const engine = await started();
  await up(engine);
  await handingOn(engine);
  await wait(engine, COMMENT);
  await turnEnds(engine, { answer: "" });
  expect([postedTo(engine, "/handoffs"), postedTo(engine, "/defers")]).toEqual([
    [],
    [{ id: COMMENT }],
  ]);
});

test("Given a comment's turn running that called wait with the comment's id, when the user interrupts the turn, then the server hears it interrupted, and of no wait", async () => {
  const engine = await started();
  await up(engine);
  await handingOn(engine);
  await wait(engine, COMMENT);
  await turnEnds(engine, { answer: "", reason: "aborted", isAborted: true });
  expect([postedTo(engine, "/defers"), postedTo(engine, "/answers")]).toEqual([
    [],
    [{ id: COMMENT, interrupted: true }],
  ]);
});

test("Given a comment whose turn ended with an answer and another comment's turn running, when the running turn calls wait with the first comment's id, then the server hears at once that the first comment waits its turn, and the running turn's answer goes to its own thread", async () => {
  const engine = await started();
  await up(engine);
  await handingOn(engine);
  await turnEnds(engine, {});
  await changeRunning(engine);
  const waited = await wait(engine, COMMENT);
  const heardAtOnce = postedTo(engine, "/defers");
  await engine.raise("turn.complete", eventOf("turn.complete, a change of spot's"));
  await settle();
  expect([waited, heardAtOnce, postedTo(engine, "/answers").at(-1)]).toEqual([
    SHOWN,
    [{ id: COMMENT }],
    { id: CHANGE, answer: eventOf("turn.complete, a change of spot's").answer },
  ]);
});

test("Given a comment waiting its turn, when a later turn's Agent call names its id, then the server hears that its work runs again", async () => {
  const engine = await started();
  await up(engine);
  await handingOn(engine);
  await wait(engine, COMMENT);
  await turnEnds(engine, { answer: WAITS });
  await changeRunning(engine);
  await engine.raise(
    "agent.spawn",
    eventOf("agent.spawn, the main loop's", { description: `(${COMMENT}) What counts` }),
    () => nextOf("agent.spawn"),
  );
  expect(postedTo(engine, "/resumes")).toEqual([{ id: COMMENT }]);
});

test("Given a comment's turn running, when the turn calls wait with an id that no prompt of the page has, then it refuses, naming the id, and the server hears of no wait", async () => {
  const engine = await started();
  await up(engine);
  await handingOn(engine);
  const unknown = "00000000-0000-4000-8000-000000000000";
  expect([await wait(engine, unknown), postedTo(engine, "/defers")]).toEqual([
    { deny: `spot: no comment or reply of the page has the id "${unknown}".` },
    [],
  ]);
});
