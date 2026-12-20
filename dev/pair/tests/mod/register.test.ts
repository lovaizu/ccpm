// The cases of hooks/register.ts, run by `claude plugin test`.
import { expect, test } from "claude-code/testing";
import { NOTICE_LINE, POINT_LINE, TURN_LINE, skillOf, textsOf, worldOf } from "./world";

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

test("Given a session that never saw /pair:up, such as a piece's, the evaluator's, or a CI agent's, when session.start is raised and the clock advances an hour, then no process.spawn, tool.register, or timer happens, and no row is drawn", async ($, on) => {
  const world = worldOf($, on);
  await $.session.start(START);
  await world.clock.advance(60 * 60 * 1000);
  expect(world.children).toEqual([]);
  expect(world.tools).toEqual([]);
  expect(world.runs).toEqual([]);
  expect(world.session.appended()).toEqual([]);
});

test("Given a conversation whose mark was kept, when session.start is raised, as at a resume or a reload, then the machinery starts once", async ($, on) => {
  const world = worldOf($, on, { isUp: true });
  await $.session.start(START);
  await world.clock.settle();
  expect(world.children).toHaveLength(1);
});

test("Given a skill.prompt of pair's up in a new conversation, when it is raised, then the conversation is marked up and the machinery starts once", async ($, on) => {
  const world = worldOf($, on);
  await world.up();
  expect(world.states).toContainEqual({ key: "isUp", value: true, lasts: "transcript" });
  expect(world.tools).toHaveLength(3);
});

test("Given a skill.prompt of rn's up, when it is raised, then the conversation is not marked and nothing starts", async ($, on) => {
  const world = worldOf($, on);
  await $.skill.prompt(skillOf("up", "rn"));
  await world.clock.settle();
  expect(world.states).toEqual([]);
  expect(world.children).toEqual([]);
});

test("Given a skill.prompt of pair's dn, when it is raised, then the mod does nothing", async ($, on) => {
  const world = worldOf($, on);
  await $.skill.prompt(skillOf("dn"));
  await world.clock.settle();
  expect(world.states).toEqual([]);
  expect(world.runs).toEqual([]);
});

test("Given the machinery up and a notice printed by the wait, when the notice goes to the notice agent and its turn ends, then the notice leaves no row, no prompt, and no notification in the conversation, and no agent of the conversation was started", async ($, on) => {
  const world = worldOf($, on);
  world.always("sessions notice-agent turn", TURN_LINE("none"));
  await world.up();
  world.lastWait()?.print(`${NOTICE_LINE("n1")}\n`);
  await world.clock.advance(10_000);
  expect(world.ranOf("sessions notice-agent give /work")).toHaveLength(1);
  world.always("sessions notice-agent turn", TURN_LINE("ended", 1));
  await world.clock.advance(10_000);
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

test("Given a Bash tool.call that runs the wait or the notice agent's give, when it is raised, then it is denied with reserved's reason, and a Bash call of any other command passes", async ($, on) => {
  const world = worldOf($, on);
  await world.up();
  const denied = await $.tool.call({
    tool: "Bash",
    tool_use_id: "t1",
    command: "python3 /p/domain/scripts/sessions notice wait",
  });
  expect(String(denied.deny)).toContain("bell");
  const agent = await $.tool.call({
    tool: "Bash",
    tool_use_id: "t3",
    command: "python3 /p/domain/scripts/sessions notice-agent give /work",
  });
  expect(String(agent.deny)).toContain("bell");
  const passed = await $.tool.call({ tool: "Bash", tool_use_id: "t2", command: "ls" });
  expect(passed.deny).toBeUndefined();
});

test("Given a tool.run of mcp__pair__end_turn, of mcp__pair__not_answer, of mcp__pair__stop, and of another tool, when each is raised, then the first three go to endTurn, notAnswer, and stop and the other passes", async ($, on) => {
  const world = worldOf($, on);
  await world.up();
  expect(await $.tool.run(CALL("mcp__pair__end_turn"))).toMatchObject({ isEnd: true });
  expect(String((await $.tool.run(CALL("mcp__pair__not_answer"))).result)).toContain("Noted");
  expect(String((await $.tool.run(CALL("mcp__pair__stop"))).result)).toContain("bell stopped");
  expect((await $.tool.run(CALL("Read"))).result).toBe("bottom");
});

test("Given the text of a point's row, when ui.render of pair's point is raised, then it draws every line of the text whole, each its own Text", async ($, on) => {
  worldOf($, on);
  const drawn = await $.ui.render({
    surface: "terminal",
    component: "point",
    requestId: "row:1",
    plugin: "pair",
    props: { text: "Merge it?\n1. Yes\n2. No\nThe piece said:\nIt is ready." },
  });
  expect(textsOf(drawn)).toEqual([
    "Merge it?",
    "1. Yes",
    "2. No",
    "The piece said:",
    "It is ready.",
  ]);
});

const USE = (tool: string, id: string, input: unknown, isExpanded?: boolean) => ({
  surface: "terminal" as const,
  component: "ToolUse" as const,
  requestId: id,
  plugin: "*",
  props: {
    tool_use_id: id,
    tool,
    input,
    isRunning: false,
    isErrored: false,
    isInterrupted: false,
    ...(isExpanded === undefined ? {} : { isExpanded }),
  },
});
const RESULT = (tool: string, id: string, isExpanded?: boolean) => ({
  surface: "terminal" as const,
  component: "ToolResult" as const,
  requestId: id,
  plugin: "*",
  props: {
    tool_use_id: id,
    tool,
    output: "Noted",
    isErrored: false,
    ...(isExpanded === undefined ? {} : { isExpanded }),
  },
});
const GROUP = (ids: [string, string][], isExpanded = false) => ({
  surface: "terminal" as const,
  component: "ToolGroup" as const,
  requestId: "g1",
  plugin: "*",
  props: {
    isActive: false,
    isExpanded,
    calls: ids.map(([tool, id]) => ({
      tool,
      tool_use_id: id,
      input: {},
      isRunning: false,
      isErrored: false,
      isInterrupted: false,
    })),
  },
});

async function ownCallsOf(
  $: Parameters<Parameters<typeof test>[1]>[0],
  on: Parameters<Parameters<typeof test>[1]>[1],
) {
  const world = worldOf($, on);
  await world.up();
  const root = (world.children[0]?.argv[1] ?? "").replace(/\/domain\/scripts\/sessions$/, "");
  expect(root).not.toBe("");
  const calls = [
    {
      tool: "Bash",
      tool_use_id: "own-bash",
      command: `CLAUDE_PLUGIN_DATA=/data python3 ${root}/domain/scripts/points close p1`,
    },
    {
      tool: "Bash",
      tool_use_id: "own-quoted",
      command: `CLAUDE_PLUGIN_DATA="/my data" python3 "${root}/domain/scripts/records" sync`,
    },
    {
      tool: "Bash",
      tool_use_id: "own-plain",
      command: `python3 ${root}/domain/scripts/points close p1`,
    },
    {
      tool: "Bash",
      tool_use_id: "other-assigned",
      command: "CLAUDE_PLUGIN_DATA=/data python3 /elsewhere/domain/scripts/x",
    },
    { tool: "Read", tool_use_id: "own-read", file_path: "/data/records/a.md" },
    { tool: "Read", tool_use_id: "root-read", file_path: `${root}/domain/orchestrator.md` },
    { tool: "Read", tool_use_id: "root-near-read", file_path: `${root}-other/a.md` },
    { tool: "Bash", tool_use_id: "user-bash", command: "ls -la" },
    { tool: "Bash", tool_use_id: "other-script", command: "python3 /elsewhere/domain/scripts/x" },
    { tool: "Read", tool_use_id: "user-read", file_path: "/work/README.md" },
    { tool: "Read", tool_use_id: "near-read", file_path: "/data-other/a.md" },
  ];
  for (const call of calls) await $.tool.call(call);
  return root;
}

test("Given pair's own calls, which are end_turn, not_answer, stop, a Bash that runs a script of pair's domain/scripts, and a Read under the data folder or under pair's own folder, when ui.render of each one's call and result is raised, then none draws any text", async ($, on) => {
  await ownCallsOf($, on);
  const own: [string, string, unknown][] = [
    ["mcp__pair__end_turn", "t1", {}],
    ["mcp__pair__not_answer", "t1", {}],
    ["mcp__pair__stop", "t1", {}],
    ["Bash", "own-bash", { command: "python3 pair points close p1" }],
    ["Bash", "own-quoted", { command: "x" }],
    ["Bash", "own-plain", { command: "x" }],
    ["Read", "own-read", { file_path: "/data/records/a.md" }],
    ["Read", "root-read", { file_path: "/root/domain/orchestrator.md" }],
  ];
  for (const [tool, id, input] of own) {
    expect(textsOf(await $.ui.render(USE(tool, id, input)))).toEqual([]);
    expect(textsOf(await $.ui.render(RESULT(tool, id)))).toEqual([]);
  }
});

test("Given a user's own Bash and Read, a script outside pair's folder, a Read beside the data folder, and a Read beside pair's own folder, when ui.render of each one's call and result is raised, then it is not drawn as nothing", async ($, on) => {
  await ownCallsOf($, on);
  for (const id of [
    "user-bash",
    "other-script",
    "other-assigned",
    "user-read",
    "near-read",
    "root-near-read",
  ]) {
    const tool = id.endsWith("read") ? "Read" : "Bash";
    for (const row of [USE(tool, id, {}), RESULT(tool, id)]) {
      const kept = await $.ui.render(row);
      expect(kept).not.toEqual(expect.objectContaining({ children: [] }));
    }
  }
});

test("Given a folded group, when ui.render of it is raised, then it draws nothing where every call is pair's own, and stays where one call is another's", async ($, on) => {
  await ownCallsOf($, on);
  const own = await $.ui.render(
    GROUP([
      ["Bash", "own-bash"],
      ["Read", "own-read"],
    ]),
  );
  expect(own).toEqual(expect.objectContaining({ children: [] }));
  const mixed = await $.ui.render(
    GROUP([
      ["Bash", "own-bash"],
      ["Bash", "user-bash"],
    ]),
  );
  expect(mixed).not.toEqual(expect.objectContaining({ children: [] }));
});

test("Given pair's own calls and an own group, when ui.render of each is raised with isExpanded true, as in ctrl+o, then none is drawn as nothing", async ($, on) => {
  await ownCallsOf($, on);
  const rows = [
    USE("Bash", "own-bash", {}, true),
    RESULT("Bash", "own-bash", true),
    USE("mcp__pair__end_turn", "t1", {}, true),
    GROUP([["Bash", "own-bash"]], true),
  ];
  for (const row of rows) {
    expect(await $.ui.render(row)).not.toEqual(expect.objectContaining({ children: [] }));
  }
});

test("Given a point that waits and the user's turn ended, when turn.complete is raised, then the point's line and its row are appended once to the conversation", async ($, on) => {
  const world = worldOf($, on);
  await world.up();
  await $.turn.start({ text: "go", turnId: "t1" });
  world.print("points next", POINT_LINE("p1", "Merge it?\n1. Yes\n2. No"));
  world.always("points open", POINT_LINE("p1", "Merge it?\n1. Yes\n2. No"));
  await $.turn.complete(COMPLETE);
  await world.clock.settle();
  expect(world.session.appended()).toHaveLength(2);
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

const SEND = (to: string, origin: { kind: "model" } | { kind: "plugin"; name: string }) =>
  ({ to, text: "Which one?", origin }) as const;

test("Given a session that pair started and its model's SendMessage to a name that no agent of the session carries, when session.send is raised, then it is refused and the reason tells the model to ask by ending its turn", async ($, on) => {
  const world = worldOf($, on);
  world.env = { PAIR_SESSION: "1" };
  world.agents = [{ id: "a1", name: "helper" }];
  const sent = await $.session.send(SEND("pair-w24-p1", { kind: "model" }));
  expect(sent.isDelivered).toBe(false);
  expect(String(sent.reason)).toContain("ending your turn with the question");
});

test("Given a session that pair started and its model's SendMessage to an agent of the session by its id and by its name, when session.send is raised, then each passes", async ($, on) => {
  const world = worldOf($, on);
  world.env = { PAIR_SESSION: "1" };
  world.agents = [{ id: "a1", name: "helper" }];
  expect((await $.session.send(SEND("a1", { kind: "model" }))).isDelivered).toBe(true);
  expect((await $.session.send(SEND("helper", { kind: "model" }))).isDelivered).toBe(true);
});

test("Given a session that pair started and a plugin's send, such as spot's reply to its worker, when session.send is raised, then it passes", async ($, on) => {
  const world = worldOf($, on);
  world.env = { PAIR_SESSION: "1" };
  world.agents = [];
  const sent = await $.session.send(SEND("a1", { kind: "plugin", name: "spot" }));
  expect(sent.isDelivered).toBe(true);
});

test("Given a session that pair didn't start, when its model's SendMessage to another session is raised, then it passes", async ($, on) => {
  const world = worldOf($, on);
  world.env = {};
  const sent = await $.session.send(SEND("other", { kind: "model" }));
  expect(sent.isDelivered).toBe(true);
});
