// spot's mod as the tests of its hooks drive it, on the double of Claude Code's engine: a session
// started, /spot:up run, the page's commands pulled, and what the mod posted to the server.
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
    "/progress",
    "/results",
    "/answers",
    "/handoffs",
    "/resumes",
    "/defers",
    "/passes",
    "/interims",
    "/questions",
    "/choices",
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

/** Has the comment of the record go to the session while Claude Code is idle, its turn running. */
export async function commentRunning(engine: Engine): Promise<void> {
  engine.answer("prompt.submit", "prompt.submit, taken");
  engine.during("prompt.submit", () =>
    engine.raise("turn.start", eventOf("turn.start, a comment of spot's")),
  );
  await pull(engine, "http.fetch, the commands, a comment");
}

/**
 * Has the comment of the record that asks to be handed on go to the session while Claude Code is
 * idle, its turn running.
 */
export async function handingOn(engine: Engine): Promise<void> {
  engine.answer("prompt.submit", "prompt.submit, taken");
  engine.during("prompt.submit", () =>
    engine.raise("turn.start", eventOf("turn.start, a comment of spot's that a subagent answers")),
  );
  await pull(engine, "http.fetch, the commands, a question to hand on");
}

/** Has the change of the record go to the session while Claude Code is idle, its turn running. */
export async function changeRunning(engine: Engine): Promise<void> {
  engine.answer("prompt.submit", "prompt.submit, taken");
  engine.during("prompt.submit", () =>
    engine.raise("turn.start", eventOf("turn.start, a change of spot's")),
  );
  await pull(engine, "http.fetch, the commands, a change");
}

/** Has the reply of the record go to the session while Claude Code is idle, its turn running. */
export async function replyRunning(engine: Engine): Promise<void> {
  engine.answer("prompt.submit", "prompt.submit, taken");
  engine.during("prompt.submit", () =>
    engine.raise("turn.start", eventOf("turn.start, a reply of spot's")),
  );
  await pull(engine, "http.fetch, the commands, a reply while busy");
}
