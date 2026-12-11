// spot's mod as the tests of its hooks drive it, on the double of Claude Code's engine: a session
// started, /spot:up run, the page's commands pulled, a comment's worker started, and what the mod
// posted to the server.
import { register } from "../../../../../plugins/spot/hooks/register";
import { engineFor, eventOf, settle, type CallName, type Engine } from "./engine";

/** What spot posted to the server's `path`, each body read from its JSON, in order. */
export function postedTo(engine: Engine, path: string): unknown[] {
  return engine
    .argsOf("http.fetch")
    .filter(([url]) => url === `http://spot${path}`)
    .map(([, init]) => JSON.parse((init as { body: string }).body));
}

/**
 * Gives the engine with spot's mod, as a session has started: the environment holds no
 * SPOT_ADDRESS, the header reads a branch with no remote and a turn's usage, each post reaches the
 * server, and each notice shows.
 */
export async function started(): Promise<Engine> {
  const engine = engineFor(register);
  engine.always("env.get SPOT_ADDRESS", "env.get SPOT_ADDRESS, unset");
  engine.always("tool.register", "tool.register");
  engine.always("process.run git", "process.run, git branch on a branch");
  engine.always("process.run gh", "process.run, gh pr view with no remote");
  engine.always("session.usage", "session.usage, after a turn");
  for (const path of [
    "/session",
    "/results",
    "/states",
    "/messages",
    "/endings",
    "/permission-ends",
  ]) {
    engine.always(`http.fetch ${path}`, "http.fetch, a post to the server");
  }
  engine.always("ui.toast", "ui.toast");
  await engine.raise("session.start", eventOf("session.start"));
  return engine;
}

/** Has /spot:up start the server inside the sandbox, with `spawned` as its process. */
export async function up(
  engine: Engine,
  spawned: CallName = "process.spawn, the server ready, then stopped by /stop",
): Promise<unknown> {
  engine.answer("env.get SANDBOX_NAME", "env.get SANDBOX_NAME, inside the Docker Sandbox lovaizu");
  engine.answer("process.hookEnv", "process.hookEnv");
  engine.answer("process.spawn", spawned);
  engine.answer("http.fetch /spot-probe", "http.fetch, the probe of a port not published");
  const result = await engine.raise("tool.run mcp__spot__start", eventOf("tool.run, start"));
  await settle();
  return result;
}

/** Has the mod pull the page's commands once, which the server answers with the record `pulled`. */
export async function pull(engine: Engine, pulled: CallName): Promise<void> {
  engine.answer("http.fetch /commands", pulled);
  engine.tick();
  await settle();
}

/** The comment of the record "http.fetch, the commands, a comment", by its command's id. */
export const COMMENT = "16327cd5-aec0-48d6-8720-7627ac96265f";

/** A second comment on the file of the record's comment, by its command's id. */
export const NEXT = "5b0c1e7e-1f6a-4a3f-9d3e-2c1b0a9f8e7d";

/** The second comment as the server hands it to the mod. */
export const NEXT_COMMENT = {
  id: NEXT,
  command: "comment",
  params: { path: "README.md", start: 5, end: 5, comment: "And this one?" },
};

/** The worker that the engine starts for a comment, by its agentId. */
export const WORKER = "ad39d4618642b2225";

/**
 * Has the server answer the mod's ask for the workers' model with `chosen`, `{}` where the page
 * keeps the session's.
 */
export function chooseModel(engine: Engine, chosen: { model?: string } = {}): void {
  engine.answerWith("http.fetch /model", "http.fetch, the commands, none", {
    text: JSON.stringify(chosen),
  });
}

/**
 * Has the mod pull the commands `commands`, each `{ id, command, params }` as the server hands it
 * to the mod.
 */
export async function pullCommands(engine: Engine, commands: unknown[]): Promise<void> {
  engine.answerWith("http.fetch /commands", "http.fetch, the commands, none", {
    text: JSON.stringify(commands),
  });
  engine.tick();
  await settle();
}

/**
 * Has the comment of the record come from the page, and its worker start in the session's model.
 */
export async function commentWorking(engine: Engine): Promise<void> {
  chooseModel(engine);
  engine.answer("agent.spawn", "agent.spawn, a worker started");
  await pull(engine, "http.fetch, the commands, a comment");
}
