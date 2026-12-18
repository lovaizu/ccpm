// The cases of hooks/notice-agent.ts, run by `claude plugin test`.
import { expect, test } from "claude-code/testing";
import { taskOf } from "../../../../plugins/pair/hooks/notice-agent";
import { worldOf } from "./world";

test('Given a mod that starts, when registerNoticeAgent runs, then the agent is registered once with name "notice-agent", model "sonnet", tools Read, Bash, Grep, and Glob, disallowedTools SendMessage, permissionMode that asks nothing, and a prompt that points to domain/notice-agent.md under $.plugin.root', async ($, on) => {
  const world = worldOf($, on);
  await world.up();
  expect(world.agents).toHaveLength(1);
  expect(world.agents[0]).toMatchObject({
    name: "notice-agent",
    model: "sonnet",
    tools: ["Read", "Bash", "Grep", "Glob"],
    disallowedTools: ["SendMessage"],
    permissionMode: "bypassPermissions",
  });
  expect(world.agents[0]?.prompt).toContain("/domain/notice-agent.md");
});

test("Given three notices, when taskOf reads them, then it gives one line for each notice, as the script printed it, in the order given", () => {
  const notices = ["a", "b", "c"].map((id) => ({ id, line: `{"id":"${id}"}` }));
  expect(taskOf(notices)).toBe('{"id":"a"}\n{"id":"b"}\n{"id":"c"}');
});

test("Given no notice, when taskOf reads none, then it gives a task that says there are none, never an empty one", () => {
  expect(taskOf([])).toContain("no notices");
  expect(taskOf([]).trim()).not.toBe("");
});
