import { expect, test } from "bun:test";
import { eventOf, nextOf, resultOf, settle, type Engine } from "./engine";
import { postedTo, pull, started, up } from "./mod";

// The comment of the record whose turn hands its work on, by its command's id.
const COMMENT = "a13adb8c-d358-43a8-af36-8b7c5037746a";
// The subagent that the main loop of the record started, and one more for a second change.
const FIRST = "a886c21a08b363afd";
const SECOND = "a0f1e2d3c4b5a6978";
const FIRST_CHANGE = eventOf("agent.spawn, the main loop's", {
  description: "Change: make add add",
  prompt: "In calc.py, make add return a + b.",
});
const SECOND_CHANGE = eventOf("agent.spawn, the main loop's", {
  description: "Change: say 42",
  prompt: "In README.md, line 3, say 42.",
});
const HELD =
  "spot holds this change until the change before it ends, as changes run one at a time in the order they came, and then starts it; its report comes to you as any subagent's does. End your turn as the comment's instructions say, saying it waits behind an earlier change.";

/** Has the comment of the record go to the session while Claude Code is idle, its turn running. */
async function commentRunning(engine: Engine): Promise<void> {
  engine.answer("prompt.submit", "prompt.submit, taken");
  engine.during("prompt.submit", () =>
    engine.raise("turn.start", eventOf("turn.start, a comment of spot's that a subagent answers")),
  );
  await pull(engine, "http.fetch, the commands, a question to hand on");
}

/** Raises the spawn `e` in the comment's turn, which `next` answers, and gives what the hook gave. */
function spawn(engine: Engine, e: unknown, next: () => unknown): Promise<unknown> {
  return engine.raise("agent.spawn", e, next);
}

/** Has the change `FIRST_CHANGE` run in the subagent `FIRST`, and `SECOND_CHANGE` come behind it. */
async function secondHeld(engine: Engine): Promise<unknown> {
  await commentRunning(engine);
  await spawn(engine, FIRST_CHANGE, () => nextOf("agent.spawn"));
  return spawn(engine, SECOND_CHANGE, () => {
    throw new Error("a held change reached the engine");
  });
}

/** Raises the report of the record as that of the subagent `agentId`, and gives what the hook gave. */
async function reportOf(engine: Engine, agentId: string): Promise<unknown> {
  const result = await engine.raise(
    "agent.report",
    eventOf("agent.report, the subagent", { agentId }),
    () => nextOf("agent.report"),
  );
  await settle();
  return result;
}

test("Given a change running in a subagent, when the main loop asks for another change, then the mod refuses that spawn, saying it holds it, and starts nothing", async () => {
  const engine = await started();
  await up(engine);
  expect([await secondHeld(engine), engine.argsOf("agent.spawn")]).toEqual([{ deny: HELD }, []]);
});

test("Given a change held behind one running, when the running change's subagent reports, then the mod starts the held change with the call's own words", async () => {
  const engine = await started();
  await up(engine);
  await secondHeld(engine);
  engine.answerWith("agent.spawn", "agent.spawn, started", { agentId: SECOND });
  engine.always("prompt.submit", "prompt.submit, taken");
  await reportOf(engine, FIRST);
  expect(engine.argsOf("agent.spawn")).toEqual([
    [
      {
        prompt: SECOND_CHANGE.prompt,
        description: SECOND_CHANGE.description,
        subagentType: SECOND_CHANGE.subagentType,
        model: undefined,
      },
    ],
  ]);
});

test("Given a held change that the mod started, when its subagent reports, then spot takes the report to give to the session, as for any subagent of a comment", async () => {
  const engine = await started();
  await up(engine);
  await secondHeld(engine);
  engine.answerWith("agent.spawn", "agent.spawn, started", { agentId: SECOND });
  await reportOf(engine, FIRST);
  expect(await reportOf(engine, SECOND)).toEqual({
    consumed: "spot gives the report to the session in a turn of its own",
  });
});

test("Given the mod starting a held change, when its own spawn reaches spot's hook, then the hook passes it on as it came", async () => {
  const engine = await started();
  await up(engine);
  await secondHeld(engine);
  const given: unknown[] = [];
  const own = eventOf("agent.spawn, the main loop's", { description: SECOND_CHANGE.description });
  engine.during("agent.spawn", () =>
    spawn(engine, own, () => given.push(own) && nextOf("agent.spawn")),
  );
  engine.answerWith("agent.spawn", "agent.spawn, started", { agentId: SECOND });
  engine.always("prompt.submit", "prompt.submit, taken");
  await reportOf(engine, FIRST);
  expect(given).toEqual([own]);
});

test("Given two changes held, when the first held change is refused as the mod starts it, then its thread shows it failed with why, and the next held change starts", async () => {
  const engine = await started();
  await up(engine);
  await secondHeld(engine);
  await spawn(engine, SECOND_CHANGE, () => {
    throw new Error("a held change reached the engine");
  });
  engine.answer("agent.spawn", "agent.spawn, no such agent");
  engine.answerWith("agent.spawn", "agent.spawn, started", { agentId: SECOND });
  engine.always("prompt.submit", "prompt.submit, taken");
  await reportOf(engine, FIRST);
  expect([postedTo(engine, "/answers"), engine.argsOf("agent.spawn").length]).toEqual([
    [
      {
        id: COMMENT,
        failed: `spot: the change didn't start: ${resultOf("agent.spawn, no such agent").deny}`,
      },
    ],
    2,
  ]);
});

test("Given a change running in a subagent, when the main loop asks a question of a subagent, then the question's subagent starts at once", async () => {
  const engine = await started();
  await up(engine);
  await commentRunning(engine);
  await spawn(engine, FIRST_CHANGE, () => nextOf("agent.spawn"));
  const question = eventOf("agent.spawn, the main loop's", {
    description: "Question: what counts",
  });
  expect(
    await spawn(engine, question, () => ({ ...nextOf("agent.spawn"), agentId: SECOND })),
  ).toEqual({ ...nextOf("agent.spawn"), agentId: SECOND });
});

test("Given a change that Claude Code refused to start, when the main loop asks for another change, then that change starts at once", async () => {
  const engine = await started();
  await up(engine);
  await commentRunning(engine);
  await spawn(engine, FIRST_CHANGE, () => resultOf("agent.spawn, no such agent"));
  await settle();
  expect(await spawn(engine, SECOND_CHANGE, () => nextOf("agent.spawn"))).toEqual(
    nextOf("agent.spawn"),
  );
});

test("Given no change held, when the running change's subagent reports, then the next change starts at once", async () => {
  const engine = await started();
  await up(engine);
  await commentRunning(engine);
  await spawn(engine, FIRST_CHANGE, () => nextOf("agent.spawn"));
  engine.always("prompt.submit", "prompt.submit, taken");
  await reportOf(engine, FIRST);
  expect(
    await spawn(engine, SECOND_CHANGE, () => ({ ...nextOf("agent.spawn"), agentId: SECOND })),
  ).toEqual({ ...nextOf("agent.spawn"), agentId: SECOND });
});
