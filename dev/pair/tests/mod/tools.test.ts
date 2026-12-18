// The cases of hooks/tools.ts, run by `claude plugin test`. Each body is a return marked
// TODO(rn@ccpm) until the first task of development fills it from its title; the kit has no skip.
import { test } from "claude-code/testing";

test("Given a mod that starts, when registerTools runs, then two tools are registered, named mcp__pair__end_turn and mcp__pair__stop", () => {
  // TODO(rn@ccpm): the first task of development fills case 1 of tools from its title.
  return;
});

test("Given the tool end_turn, when endTurn runs, then it gives { result, isEnd: true } and calls nothing else of the engine", () => {
  // TODO(rn@ccpm): the first task of development fills case 2 of tools from its title.
  return;
});

test("Given nothing busy and nothing open, when stop runs, then stopRunning is called once and the result says no notice was left open", () => {
  // TODO(rn@ccpm): the first task of development fills case 3 of tools from its title.
  return;
});

test("Given the agent busy and the clock at 0, when the clock advances 30 s and the agent ends, then stop resolves then, stopRunning is called, and the 30 s left of the wait are not waited", () => {
  // TODO(rn@ccpm): the first task of development fills case 4 of tools from its title.
  return;
});

test("Given a notice that stays open, when the clock advances STOP_WAIT_MS (60000), then stopRunning is called and the result says how many notices were left open", () => {
  // TODO(rn@ccpm): the first task of development fills case 5 of tools from its title.
  return;
});

test("Given a stop that resolves, when its result is read, then the feeds were stopped before the result came, so that no process or timer outlives the turn", () => {
  // TODO(rn@ccpm): the first task of development fills case 6 of tools from its title.
  return;
});
