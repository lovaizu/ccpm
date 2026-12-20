import { expect, test } from "bun:test";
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
  started,
  toldMainLoop,
  up,
  WORKER,
} from "./mod";

const STOPPED = eventOf("agent.report, a worker", { status: "stopped", text: "" });

async function pullStop(engine: Engine, exchanges: string[]): Promise<void> {
  await pullCommands(engine, [{ id: exchanges[0], command: "stop", params: { exchanges } }]);
}

// The page's next pull comes once the pull that took the comment has ended.
function stopsDuring(engine: Engine, route: string, exchanges: string[]): void {
  engine.during(route, async () => {
    await settle();
    await pullStop(engine, exchanges);
  });
}

// The call that the stop came during resolves only once the stop's own pull has settled.
async function afterTheStop(): Promise<void> {
  await settle();
  await settle();
  await settle();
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
  expect([reported, postedTo(engine, "/endings"), toldMainLoop(engine)]).toEqual([
    { consumed: "spot took the worker's report for the page and the session" },
    [{ id: COMMENT, stopped: true }],
    [COMMENT_PROMPT],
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

test("Given a comment whose worker's model is still being read, when the page stops it, then no worker starts, and its thread shows it stopped", async () => {
  const engine = await started();
  await up(engine);
  stopsDuring(engine, "http.fetch /model", [COMMENT]);
  chooseModel(engine);
  await pull(engine, "http.fetch, the commands, a comment");
  await afterTheStop();
  expect([
    engine.argsOf("agent.spawn"),
    postedTo(engine, "/endings"),
    postedTo(engine, "/states"),
  ]).toEqual([[], [{ id: COMMENT, stopped: true }], []]);
});

test("Given a comment whose worker Claude Code is still starting, when the page stops it, then the mod stops the worker by TaskStop once Claude Code gives its ID", async () => {
  const engine = await started();
  await up(engine);
  stopsDuring(engine, "agent.spawn", [COMMENT]);
  engine.answer("agent.call", "agent.call, TaskStop of a background subagent");
  await commentWorking(engine);
  await afterTheStop();
  expect(engine.argsOf("agent.call")).toEqual([[{ tool: "TaskStop", input: { task_id: WORKER } }]]);
});

test("Given a comment that left its file's queue as the worker before it reported, when the page stops it while its worker starts, then no worker starts on it, and its thread shows it stopped", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  await pullCommands(engine, [NEXT_COMMENT]);
  engine.answer("session.append", "session.append, a note");
  await engine.raise("agent.report", eventOf("agent.report, a worker"));
  stopsDuring(engine, "http.fetch /model", [NEXT]);
  chooseModel(engine);
  engine.elapse();
  await afterTheStop();
  expect([
    engine.argsOf("agent.spawn").length,
    postedTo(engine, "/endings"),
    engine.argsOf("agent.call"),
  ]).toEqual([1, [{ id: NEXT, stopped: true }], []]);
});

test("Given no work of the comment in the session, when the page stops it, then the mod stops nothing and tells the page nothing", async () => {
  const engine = await started();
  await up(engine);
  await pullStop(engine, [COMMENT]);
  expect([engine.argsOf("agent.call"), postedTo(engine, "/endings")]).toEqual([[], []]);
});
