// The cases of hooks/register.ts, run by `claude plugin test`. Each body is empty and fails
// until the first task of development fills it from its title.
import { test } from "claude-code/testing";

test("Given a session that never saw /pair:up, such as a piece's, the evaluator's, or a CI agent's, when session.start is raised and the clock advances an hour, then no process.spawn, agent.register, tool.register, or timer happens, and no row is drawn", () => {
  throw new Error("empty case 1 of register: the first task of development fills it");
});

test("Given a conversation whose mark was kept, when session.start is raised, as at a resume or a reload, then the machinery starts once", () => {
  throw new Error("empty case 2 of register: the first task of development fills it");
});

test("Given a skill.prompt of pair's up in a new conversation, when it is raised, then the conversation is marked up and the machinery starts once", () => {
  throw new Error("empty case 3 of register: the first task of development fills it");
});

test("Given a skill.prompt of rn's up, when it is raised, then the conversation is not marked and nothing starts", () => {
  throw new Error("empty case 4 of register: the first task of development fills it");
});

test("Given a skill.prompt of pair's dn, when it is raised, then the mod does nothing", () => {
  throw new Error("empty case 5 of register: the first task of development fills it");
});

test("Given the machinery up and a notice printed by the wait, when the notice agent settles it and its report comes, then session.append, prompt.submit, and ui.notify were never called by pair", () => {
  throw new Error("empty case 6 of register: the first task of development fills it");
});

test("Given a turn.complete of the main conversation, when it is raised, then the points are polled once", () => {
  throw new Error("empty case 7 of register: the first task of development fills it");
});

test("Given a turn.complete of a subagent, when it is raised, then the points are not polled", () => {
  throw new Error("empty case 8 of register: the first task of development fills it");
});

test("Given an agent.report, when it is raised, then it goes to report.takeReport and its answer is returned", () => {
  throw new Error("empty case 9 of register: the first task of development fills it");
});

test("Given a Bash tool.call that runs the wait, when it is raised, then it is denied with reserved's reason, and a Bash call of any other command passes", () => {
  throw new Error("empty case 10 of register: the first task of development fills it");
});

test("Given a tool.run of mcp__pair__end_turn, of mcp__pair__stop, and of another tool, when each is raised, then the first two go to endTurn and stop and the other passes", () => {
  throw new Error("empty case 11 of register: the first task of development fills it");
});

test('Given a ui.render of AbovePrompt, and of the row named "pair.point", when each is raised, then the first draws the band and the second draws the point from the row\'s data', () => {
  throw new Error("empty case 12 of register: the first task of development fills it");
});
