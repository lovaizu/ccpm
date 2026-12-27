import { expect, test } from "bun:test";
import { eventOf, settle, type Engine } from "./engine";
import {
  bodyOf,
  COMMENT,
  commentWorking,
  NEXT,
  NEXT_COMMENT,
  pullCommands,
  spawnedEnv,
  started,
  up,
} from "./mod";

const THREAD_POSTS = ["http://spot/messages", "http://spot/states", "http://spot/endings"];

function threadPostsFrom(engine: Engine, from: number): unknown[] {
  return engine.calls
    .slice(from)
    .filter(({ call, args }) => call === "http.fetch" && THREAD_POSTS.includes(String(args[0])))
    .map(({ args }) => [args[0], bodyOf(args[1])]);
}

async function down(engine: Engine): Promise<void> {
  engine.answer("http.fetch /stop", "http.fetch, a post to the server");
  engine.during("http.fetch /stop", () => engine.stopProcesses());
  await engine.raise("tool.run mcp__spot__stop", eventOf("tool.run, stop"));
  await settle();
}

test("Given a comment's worker at work, when /spot:dn runs, the worker writes to its thread and reports done, and /spot:up runs, then the next server starts told that the comment still runs and hears the message and then the state done", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  await down(engine);
  const whileDown = engine.calls.length;
  await engine.raise("tool.call mcp__spot__thread", eventOf("tool.run, thread of a worker"));
  engine.answer("session.append", "session.append, a note");
  await engine.raise("agent.report", eventOf("agent.report, a worker"));
  await settle();
  const toldWhileDown = threadPostsFrom(engine, whileDown);
  const upAgain = engine.calls.length;
  await up(engine);
  expect([
    toldWhileDown,
    spawnedEnv(engine, -1).SPOT_WORKING,
    threadPostsFrom(engine, upAgain),
  ]).toEqual([
    [],
    COMMENT,
    [
      ["http://spot/messages", { id: COMMENT, text: "Got it: Say hello." }],
      ["http://spot/states", { id: COMMENT, state: "done" }],
    ],
  ]);
});

test("Given a comment that waits on the file of a comment at work, when /spot:dn and then /spot:up run, then the next server starts told that both still run", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  engine.answer("session.append", "session.append, a note");
  await pullCommands(engine, [NEXT_COMMENT]);
  await down(engine);
  await up(engine);
  expect(String(spawnedEnv(engine, -1).SPOT_WORKING).split(",").sort()).toEqual(
    [COMMENT, NEXT].sort(),
  );
});
