import { expect, mock, test } from "bun:test";
import * as commands from "../../../../../plugins/spot/hooks/commands";
import { resultOf, type CallName } from "./engine";

// The command table with a comment routed to a plugin's agent, which the mod keeps a route for
// though no command of spot's table takes it yet; every other command keeps its own route.
const COMMANDS = "../../../../../plugins/spot/hooks/commands";
const { idOfPrompt, routeOf } = commands;
let agent = "";
mock.module(COMMANDS, () => ({
  idOfPrompt,
  routeOf: (command: string) =>
    command === "comment"
      ? {
          to: "agent",
          agent,
          text: (params: { comment: string }, id: string) => `${id}: ${params.comment}`,
        }
      : routeOf(command),
}));
// The mod, loaded once the table above stands in for spot's own.
const { postedTo, pull, started, up } = await import("./mod");

const QUESTION = "16327cd5-aec0-48d6-8720-7627ac96265f";

// What the mod spawned and posted back, once it pulls the comment for `named`, the engine's spawn
// answering with the record `spawned`.
async function spawnFor(named: string, spawned: CallName) {
  agent = named;
  const engine = await started();
  await up(engine);
  engine.answer("agent.spawn", spawned);
  await pull(engine, "http.fetch, the commands, a comment");
  return [engine.argsOf("agent.spawn"), postedTo(engine, "/results")];
}

test("Given a command routed to a plugin's agent, when the mod pulls it, then it spawns the agent on the command's text and the result is the agent's id", async () => {
  expect(await spawnFor("general-purpose", "agent.spawn, started")).toEqual([
    [[{ subagentType: "general-purpose", prompt: `${QUESTION}: Why does this line say 41?` }]],
    [{ id: QUESTION, result: { agentId: "a886c21a08b363afd" } }],
  ]);
});

test("Given a command routed to an agent that Claude Code doesn't have, when the mod pulls it, then the result is a refusal with Claude Code's words", async () => {
  const [, results] = await spawnFor("no-such-agent-of-spot", "agent.spawn, no such agent");
  expect(results).toEqual([
    { id: QUESTION, result: { error: resultOf("agent.spawn, no such agent").deny } },
  ]);
});
