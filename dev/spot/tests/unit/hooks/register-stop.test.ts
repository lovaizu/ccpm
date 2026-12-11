import { expect, test } from "bun:test";
import { eventOf, nextOf, settle, type Engine } from "./engine";
import { changeRunning, commentRunning, handingOn, postedTo, pull, started, up } from "./mod";

// The comment of the record whose turn runs, the comment whose turn hands its work on, and the
// change of the record, by their commands' ids.
const ASKING = "16327cd5-aec0-48d6-8720-7627ac96265f";
const COMMENT = "a13adb8c-d358-43a8-af36-8b7c5037746a";
const CHANGE = "86687345-1ea2-45c0-9f33-d5d7cb3a07f5";
// The subagent that the main loop of the record started.
const FIRST = "a886c21a08b363afd";
const HANDING = eventOf("agent.spawn, the main loop's", {
  description: `(${COMMENT}) What counts`,
});
const ASKED = eventOf("tool.call, AskUserQuestion of the main loop");

async function pullStop(engine: Engine, exchanges: string[]): Promise<void> {
  engine.answerWith("http.fetch /commands", "http.fetch, the commands, none", {
    text: JSON.stringify([{ id: exchanges[0], command: "stop", params: { exchanges } }]),
  });
  engine.tick();
  await settle();
}

// What the main conversation's calls and the turns' aborts were, once the page stopped the comment
// that hands its work on, with TaskStop answered as for a subagent in the background.
async function stoppedHanded(engine: Engine): Promise<unknown[]> {
  engine.answer("agent.call", "agent.call, TaskStop of a background subagent");
  await pullStop(engine, [COMMENT]);
  return [engine.argsOf("agent.call"), engine.argsOf("turn.abort")];
}

async function handedOn(engine: Engine): Promise<void> {
  await handingOn(engine);
  await engine.raise("agent.spawn", HANDING, () => nextOf("agent.spawn"));
  await engine.raise(
    "turn.complete",
    eventOf("turn.complete, a comment of spot's handed to a subagent"),
  );
  await settle();
}

async function firstReports(engine: Engine): Promise<void> {
  await engine.raise(
    "agent.report",
    eventOf("agent.report, the subagent", { agentId: FIRST }),
    () => nextOf("agent.report"),
  );
  await settle();
}

test("Given a comment's turn running, when the page stops its work, then the mod aborts that turn", async () => {
  const engine = await started();
  await up(engine);
  await commentRunning(engine);
  engine.answer("turn.abort", "turn.abort, the running turn");
  await pullStop(engine, [ASKING]);
  expect(engine.argsOf("turn.abort")).toEqual([
    [{ turnId: eventOf("turn.start, a comment of spot's").turnId }],
  ]);
});

test("Given a comment's turn that ends as the page stops it, when the engine refuses the abort, then the mod tells the page nothing of it", async () => {
  const engine = await started();
  await up(engine);
  await commentRunning(engine);
  engine.answer("turn.abort", "turn.abort, a turn that ended");
  await pullStop(engine, [ASKING]);
  expect([postedTo(engine, "/answers"), engine.argsOf("ui.toast")]).toEqual([[], []]);
});

test("Given a comment handed to a subagent in the background, when the page stops its work, then the mod stops the subagent by TaskStop as the main conversation's call", async () => {
  const engine = await started();
  await up(engine);
  await handedOn(engine);
  expect(await stoppedHanded(engine)).toEqual([
    [[{ tool: "TaskStop", input: { task_id: FIRST } }]],
    [],
  ]);
});

test("Given subagents of two comments running, when the page stops one comment's work, then the mod stops only that comment's subagent", async () => {
  const engine = await started();
  await up(engine);
  await handedOn(engine);
  await changeRunning(engine);
  const changing = eventOf("agent.spawn, the main loop's", { description: `(${CHANGE}) Add` });
  await engine.raise("agent.spawn", changing, () => ({
    ...nextOf("agent.spawn"),
    agentId: "a0f1e2d3c4b5a6978",
  }));
  engine.answer("agent.call", "agent.call, TaskStop of a background subagent");
  engine.answer("turn.abort", "turn.abort, the running turn");
  await pullStop(engine, [CHANGE]);
  expect(engine.argsOf("agent.call")).toEqual([
    [{ tool: "TaskStop", input: { task_id: "a0f1e2d3c4b5a6978" } }],
  ]);
});

test("Given a subagent stopped from the page that hasn't reported, when the page stops it again and the engine refuses the second TaskStop, then the mod tells the page nothing of it", async () => {
  const engine = await started();
  await up(engine);
  await handedOn(engine);
  engine.answer(
    "agent.call",
    "agent.call, TaskStop of a background subagent",
    "agent.call, TaskStop of a subagent already stopped",
  );
  await pullStop(engine, [COMMENT]);
  await pullStop(engine, [COMMENT]);
  expect([
    engine.argsOf("agent.call"),
    postedTo(engine, "/answers"),
    engine.argsOf("ui.toast"),
  ]).toEqual([
    [
      [{ tool: "TaskStop", input: { task_id: FIRST } }],
      [{ tool: "TaskStop", input: { task_id: FIRST } }],
    ],
    [],
    [],
  ]);
});

test("Given a comment whose turn ended and whose subagent another comment's turn started, when the page stops the first comment's work, then the mod stops that subagent by TaskStop and leaves the running turn", async () => {
  const engine = await started();
  await up(engine);
  await handingOn(engine);
  await engine.raise(
    "turn.complete",
    eventOf("turn.complete, a comment of spot's handed to a subagent"),
  );
  await settle();
  await changeRunning(engine);
  await engine.raise("agent.spawn", HANDING, () => nextOf("agent.spawn"));
  expect(await stoppedHanded(engine)).toEqual([
    [[{ tool: "TaskStop", input: { task_id: FIRST } }]],
    [],
  ]);
});

test("Given a subagent's report waiting for the session while another comment's turn runs, when the page stops the report's comment, then the report never goes to the session and its thread shows it interrupted", async () => {
  const engine = await started();
  await up(engine);
  await handedOn(engine);
  await changeRunning(engine);
  await firstReports(engine);
  await pullStop(engine, [COMMENT]);
  await engine.raise("turn.complete", eventOf("turn.complete, a change of spot's"));
  await settle();
  expect([postedTo(engine, "/answers"), engine.argsOf("prompt.submit").length]).toEqual([
    [
      { id: COMMENT, interrupted: true },
      { id: CHANGE, answer: eventOf("turn.complete, a change of spot's").answer },
    ],
    2,
  ]);
});

test("Given a card of a comment's turn open, when the page stops its work, then the question ends refused as stopped, and the next pull ends the card with no answers", async () => {
  const engine = await started();
  await up(engine);
  await commentRunning(engine);
  engine.answer("turn.abort", "turn.abort, the running turn");
  const asking = engine.raise("tool.call AskUserQuestion", ASKED, () => new Promise(() => {}));
  await settle();
  await pullStop(engine, [ASKING]);
  const answered = await asking;
  await pull(engine, "http.fetch, the commands, none");
  expect([answered, postedTo(engine, "/choices")]).toEqual([
    { deny: "The user stopped this work on spot's page." },
    [{ id: ASKING }],
  ]);
});

test("Given no work of the comment in the session, when the page stops it, then the mod stops nothing and tells the page nothing", async () => {
  const engine = await started();
  await up(engine);
  await commentRunning(engine);
  await pullStop(engine, [COMMENT]);
  expect([
    engine.argsOf("turn.abort"),
    engine.argsOf("agent.call"),
    postedTo(engine, "/answers"),
  ]).toEqual([[], [], []]);
});

test("Given a subagent stopped from the page, when its report comes stopped, then its thread shows it interrupted", async () => {
  const engine = await started();
  await up(engine);
  await handedOn(engine);
  engine.answer("agent.call", "agent.call, TaskStop of a background subagent");
  await pullStop(engine, [COMMENT]);
  await engine.raise(
    "agent.report",
    eventOf("agent.report, the subagent stopped", { agentId: FIRST }),
    () => nextOf("agent.report"),
  );
  await settle();
  expect(postedTo(engine, "/answers")).toEqual([{ id: COMMENT, interrupted: true }]);
});
