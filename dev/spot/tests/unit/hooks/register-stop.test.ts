import { expect, test } from "bun:test";
import { eventOf, settle, type Engine } from "./engine";
import { COMMENT, commentWorking, postedTo, pullCommands, started, up, WORKER } from "./mod";

// A second comment on the file of the record's comment.
const NEXT = "5b0c1e7e-1f6a-4a3f-9d3e-2c1b0a9f8e7d";
const NEXT_COMMENT = {
  id: NEXT,
  command: "comment",
  params: { path: "README.md", start: 5, end: 5, comment: "And this one?" },
};
const STOPPED = eventOf("agent.report, a worker", { status: "stopped", text: "" });

async function pullStop(engine: Engine, exchanges: string[]): Promise<void> {
  await pullCommands(engine, [{ id: exchanges[0], command: "stop", params: { exchanges } }]);
}

test("Given a comment's worker at work, when the page stops its work, then the mod stops the worker by TaskStop as the main conversation's call", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  engine.answer("agent.call", "agent.call, TaskStop of a background subagent");
  await pullStop(engine, [COMMENT]);
  expect(engine.argsOf("agent.call")).toEqual([[{ tool: "TaskStop", input: { task_id: WORKER } }]]);
});

test("Given a worker stopped from the page that hasn't reported, when the page stops it again and the engine refuses the second TaskStop, then the mod tells the page nothing of it", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  engine.answer(
    "agent.call",
    "agent.call, TaskStop of a background subagent",
    "agent.call, TaskStop of a subagent already stopped",
  );
  await pullStop(engine, [COMMENT]);
  await pullStop(engine, [COMMENT]);
  expect([
    engine.argsOf("agent.call").length,
    postedTo(engine, "/endings"),
    engine.argsOf("ui.toast"),
  ]).toEqual([2, [], []]);
});

test("Given a worker stopped from the page, when its report comes stopped, then its thread shows it stopped and the main loop gets no note", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  engine.answer("agent.call", "agent.call, TaskStop of a background subagent");
  await pullStop(engine, [COMMENT]);
  const reported = await engine.raise("agent.report", STOPPED);
  await settle();
  expect([reported, postedTo(engine, "/endings"), engine.argsOf("session.append")]).toEqual([
    { consumed: "spot took the worker's report for the page and the session" },
    [{ id: COMMENT, stopped: true }],
    [],
  ]);
});

test("Given a comment waiting behind one on its file, when the page stops it, then its thread shows it stopped, and no worker starts on it once the one before ends", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  await pullCommands(engine, [NEXT_COMMENT]);
  await pullStop(engine, [NEXT]);
  engine.answer("session.append", "session.append, a note");
  await engine.raise("agent.report", eventOf("agent.report, a worker"));
  engine.elapse();
  await settle();
  expect([
    postedTo(engine, "/endings"),
    engine.argsOf("agent.spawn").length,
    engine.argsOf("agent.call"),
  ]).toEqual([[{ id: NEXT, stopped: true }], 1, []]);
});

test("Given no work of the comment in the session, when the page stops it, then the mod stops nothing and tells the page nothing", async () => {
  const engine = await started();
  await up(engine);
  await pullStop(engine, [COMMENT]);
  expect([engine.argsOf("agent.call"), postedTo(engine, "/endings")]).toEqual([[], []]);
});
