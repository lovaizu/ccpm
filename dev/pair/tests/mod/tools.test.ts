// The cases of hooks/tools.ts, run by `claude plugin test`.
import { expect, test } from "claude-code/testing";
import { POINT_LINE, worldOf } from "./world";

const CALL = (tool: string) => ({ tool, tool_use_id: "t1" });

async function heldWorld($: Parameters<typeof worldOf>[0], on: Parameters<typeof worldOf>[1]) {
  const world = worldOf($, on);
  world.always("points open", POINT_LINE("p1"));
  await world.up();
  await $.turn.start({ text: "go", turnId: "t1" });
  return world;
}

test("Given a mod that starts, when registerTools runs, then three tools are registered, named mcp__pair__end_turn, mcp__pair__not_answer, and mcp__pair__stop", async ($, on) => {
  const world = worldOf($, on);
  await world.up();
  expect(world.tools).toEqual(["end_turn", "not_answer", "stop"]);
});

test("Given a mod that starts, when registerTools runs, then each of the three tools is registered with isDeferred false, so that no ToolSearch call loads them", async ($, on) => {
  const world = worldOf($, on);
  await world.up();
  expect(world.deferrals).toEqual([false, false, false]);
});

test("Given hold.mayEnd saying the turn may end, when endTurn runs, then it gives { result, isEnd: true } and calls nothing else of the engine", async ($, on) => {
  const world = worldOf($, on);
  await world.up();
  const ran = world.runs.length;
  const result = await $.tool.run(CALL("mcp__pair__end_turn"));
  expect(result).toMatchObject({ isEnd: true });
  expect(world.runs).toHaveLength(ran);
});

test("Given hold.mayEnd saying the turn may not end, when endTurn runs, then it gives a result that holds hold's reason and no isEnd, so that the turn goes on", async ($, on) => {
  await heldWorld($, on);
  const result = await $.tool.run(CALL("mcp__pair__end_turn"));
  expect(result.isEnd).toBeUndefined();
  expect(String(result.result)).toContain("p1");
  expect(String(result.result)).toContain("--answers p1");
});

test("Given the tool not_answer, when notAnswer runs, then hold.notAnswer is called once and the result gives no isEnd, so that the model goes on to answer the user", async ($, on) => {
  const world = await heldWorld($, on);
  const result = await $.tool.run(CALL("mcp__pair__not_answer"));
  expect(result.isEnd).toBeUndefined();
  expect(world.states.filter((state) => state.key === "isNotAnswered").at(-1)?.value).toBe(true);
  const ended = await $.tool.run(CALL("mcp__pair__end_turn"));
  expect(ended).toMatchObject({ isEnd: true });
});
