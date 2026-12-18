// The cases of hooks/register.ts, run by `claude plugin test`.
import { expect, test } from "claude-code/testing";
import { GLANCE_LINE, NOTICE_LINE, POINT_LINE, skillOf, textsOf, worldOf, bandOf } from "./world";

const START = { cwd: "/work", surface: "terminal", isInteractive: true } as const;
const CALL = (tool: string) => ({ tool, tool_use_id: "t1" });
const STOP = { stop_hook_active: false } as const;
const COMPLETE = {
  answer: "done",
  durationMs: 1,
  isAborted: false,
  turnId: "t1",
  reason: "end_turn",
} as const;

test("Given a session that never saw /pair:up, such as a piece's, the evaluator's, or a CI agent's, when session.start is raised and the clock advances an hour, then no process.spawn, agent.register, tool.register, or timer happens, and no row is drawn", async ($, on) => {
  const world = worldOf($, on);
  await $.session.start(START);
  await world.clock.advance(60 * 60 * 1000);
  expect(world.children).toEqual([]);
  expect(world.agents).toEqual([]);
  expect(world.tools).toEqual([]);
  expect(world.runs).toEqual([]);
  expect(world.session.appended()).toEqual([]);
});

test("Given a conversation whose mark was kept, when session.start is raised, as at a resume or a reload, then the machinery starts once", async ($, on) => {
  const world = worldOf($, on, { isUp: true });
  await $.session.start(START);
  await world.clock.settle();
  expect(world.agents).toHaveLength(1);
  expect(world.children).toHaveLength(1);
});

test("Given a skill.prompt of pair's up in a new conversation, when it is raised, then the conversation is marked up and the machinery starts once", async ($, on) => {
  const world = worldOf($, on);
  await world.up();
  expect(world.states).toContainEqual({ key: "isUp", value: true, lasts: "transcript" });
  expect(world.agents).toHaveLength(1);
  expect(world.tools).toHaveLength(3);
});

test("Given a skill.prompt of rn's up, when it is raised, then the conversation is not marked and nothing starts", async ($, on) => {
  const world = worldOf($, on);
  await $.skill.prompt(skillOf("up", "rn"));
  await world.clock.settle();
  expect(world.states).toEqual([]);
  expect(world.agents).toEqual([]);
  expect(world.children).toEqual([]);
});

test("Given a skill.prompt of pair's dn, when it is raised, then the mod does nothing", async ($, on) => {
  const world = worldOf($, on);
  await $.skill.prompt(skillOf("dn"));
  await world.clock.settle();
  expect(world.states).toEqual([]);
  expect(world.agents).toEqual([]);
  expect(world.runs).toEqual([]);
});

test("Given the machinery up and a notice printed by the wait, when the notice agent settles it and its report comes, then session.append, prompt.submit, and ui.notify were never called by pair", async ($, on) => {
  const world = worldOf($, on);
  await world.up();
  world.lastWait()?.print(`${NOTICE_LINE("n1")}\n`);
  await world.clock.advance(10_000);
  await $.agent.report({
    agentId: "agent-1",
    subagentType: "pair:notice-agent",
    provider: { plugin: "pair", tier: "user" },
    status: "completed",
    text: "",
  });
  expect(world.session.appended()).toEqual([]);
});

test("Given a turn.complete of the main conversation, when it is raised, then hold.finish runs, then points.turnEnded runs once", async ($, on) => {
  const world = worldOf($, on);
  await world.up();
  const before = world.ranOf("points next").length;
  await $.turn.complete(COMPLETE);
  await world.clock.settle();
  const written = world.states.filter(
    (state) => state.key === "heldPointId" || state.key === "isTurnRunning",
  );
  expect(written.map((state) => state.key)).toEqual(["heldPointId", "isTurnRunning"]);
  expect(world.ranOf("points next")).toHaveLength(before + 1);
});

test("Given a turn.complete of a subagent, when it is raised, then neither hold.finish nor points.turnEnded runs", async ($, on) => {
  const world = worldOf($, on);
  await world.up();
  const before = [world.states.length, world.runs.length];
  await $.turn.complete({ ...COMPLETE, agentId: "sub-1" });
  await world.clock.settle();
  expect([world.states.length, world.runs.length]).toEqual(before);
});

test("Given an agent.report, when it is raised, then it goes to report.takeReport and its answer is returned", async ($, on) => {
  const world = worldOf($, on);
  await world.up();
  const taken = await $.agent.report({
    agentId: "agent-1",
    subagentType: "pair:notice-agent",
    provider: { plugin: "pair", tier: "user" },
    status: "completed",
    text: "ended",
  });
  expect(taken).toMatchObject({ consumed: expect.stringContaining("pairbell") });
  const other = await $.agent.report({
    agentId: "agent-2",
    subagentType: "Explore",
    provider: { plugin: "engine", tier: "core" },
    status: "completed",
    text: "found",
  });
  expect(other).toMatchObject({ text: "found" });
});

test("Given a Bash tool.call that runs the wait, when it is raised, then it is denied with reserved's reason, and a Bash call of any other command passes", async ($, on) => {
  const world = worldOf($, on);
  await world.up();
  const denied = await $.tool.call({
    tool: "Bash",
    tool_use_id: "t1",
    command: "python3 /p/domain/scripts/sessions notice wait",
  });
  expect(String(denied.deny)).toContain("pairbell");
  const passed = await $.tool.call({ tool: "Bash", tool_use_id: "t2", command: "ls" });
  expect(passed.deny).toBeUndefined();
});

test("Given a tool.run of mcp__pair__end_turn, of mcp__pair__not_answer, of mcp__pair__stop, and of another tool, when each is raised, then the first three go to endTurn, notAnswer, and stop and the other passes", async ($, on) => {
  const world = worldOf($, on);
  await world.up();
  expect(await $.tool.run(CALL("mcp__pair__end_turn"))).toMatchObject({ isEnd: true });
  expect(String((await $.tool.run(CALL("mcp__pair__not_answer"))).result)).toContain("Noted");
  expect(String((await $.tool.run(CALL("mcp__pair__stop"))).result)).toContain("pairbell stopped");
  expect((await $.tool.run(CALL("Read"))).result).toBe("bottom");
});

test('Given a ui.render of AbovePrompt, and of the row named "pair.point", when each is raised, then the first draws the band and the second draws the point from the row\'s data', async ($, on) => {
  const world = worldOf($, on);
  world.always("sessions session glance", `${GLANCE_LINE("feat-a", "working", 0)}\n`);
  world.always("points open", POINT_LINE("p1", "Merge it?\n1. Yes\n2. No"));
  await world.up();
  await world.clock.advance(5000);
  const band = await bandOf($);
  expect(textsOf(band)).toEqual(["Merge it? · waits on you", "feat-a · working · just now"]);
  const row = await $.ui.render({
    surface: "terminal",
    component: "point",
    requestId: "row:1",
    plugin: "pair",
    props: { text: "Merge it?", data: JSON.parse(POINT_LINE("p1", "Merge it?")) },
  });
  expect(textsOf(row)).toContain("Merge it?");
});

test("Given a turn.start of the main conversation, and of a subagent, when each is raised, then the first runs points.turnStarted and hold.begin once and the second runs neither", async ($, on) => {
  const world = worldOf($, on);
  world.always("points open", POINT_LINE("p1"));
  await world.up();
  const asked = world.ranOf("points open").length;
  await $.turn.start({ text: "go", turnId: "t1" });
  expect(world.ranOf("points open")).toHaveLength(asked + 1);
  expect(world.states.filter((state) => state.key === "isTurnRunning").at(-1)?.value).toBe(true);
  await $.turn.start({ text: "go", turnId: "t2", agentId: "sub-1" });
  expect(world.ranOf("points open")).toHaveLength(asked + 1);
});

test("Given a classic.Stop of the main conversation, when it is raised with hold.mayEnd saying the turn may not end, and then saying it may, then the first answers { block: the reason } and the second passes; and a classic.Stop of a subagent passes without asking hold", async ($, on) => {
  const world = worldOf($, on);
  world.print("points open", POINT_LINE("p1"), POINT_LINE("p1"));
  await world.up();
  await $.turn.start({ text: "go", turnId: "t1" });
  const blocked = await $.classic.Stop(STOP);
  expect(String(blocked.block)).toContain("p1");
  world.print("points open", "");
  const passed = await $.classic.Stop(STOP);
  expect(passed.block).toBeUndefined();
  const asked = world.ranOf("points open").length;
  await $.classic.Stop({ ...STOP, agent_id: "sub-1" });
  expect(world.ranOf("points open")).toHaveLength(asked);
});
