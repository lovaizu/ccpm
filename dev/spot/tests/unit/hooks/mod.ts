import * as v from "valibot";
import { register } from "../../../../../plugins/spot/hooks/register";
import { engineFor, eventOf, settle, type CallName, type Engine } from "./engine";

const Posted = v.object({ body: v.string() });

const Spawned = v.object({ env: v.record(v.string(), v.string()) });

const Appended = v.object({
  message: v.object({
    type: v.literal("user"),
    content: v.tuple([v.object({ text: v.string() })]),
  }),
});

export function bodyOf(init: unknown): unknown {
  return JSON.parse(v.parse(Posted, init).body);
}

export function postedTo(engine: Engine, path: string): unknown[] {
  return engine
    .argsOf("http.fetch")
    .filter(([url]) => url === `http://spot${path}`)
    .map(([, init]) => bodyOf(init));
}

/** The texts that the mod added to the main loop's conversation, in the order added. */
export function toldMainLoop(engine: Engine): string[] {
  return engine
    .argsOf("session.append")
    .map(([appended]) => v.parse(Appended, appended).message.content[0].text);
}

/** `index` counts from the first process that spot spawned, or back from the last where below 0. */
export function spawnedEnv(engine: Engine, index: number): Record<string, string> {
  return v.parse(Spawned, engine.argsOf("process.spawn").at(index)?.[0]).env;
}

export async function started(): Promise<Engine> {
  const engine = engineFor(register);
  engine.always("env.get SPOT_ADDRESS", "env.get SPOT_ADDRESS, unset");
  engine.always("tool.register", "tool.register");
  engine.always("process.run git", "process.run, git branch on a branch");
  engine.always("process.run gh", "process.run, gh pr view with no remote");
  engine.always("session.usage", "session.usage, after a turn");
  for (const path of [
    "/session",
    "/parts",
    "/results",
    "/states",
    "/messages",
    "/endings",
    "/permission-ends",
  ]) {
    engine.always(`http.fetch ${path}`, "http.fetch, a post to the server");
  }
  engine.always("ui.toast", "ui.toast");
  engine.always("http.fetch /review", "http.fetch, the commands, none");
  engine.always("session.append", "session.append, a note");
  await engine.raise("session.start", eventOf("session.start"));
  return engine;
}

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

/** A session resumed by claude --resume, whose server the store kept as the session ended. */
export async function resumeKept(engine: Engine): Promise<void> {
  engine.answer("store.get", "store.get, the server kept");
  engine.answer("store.delete", "store.delete");
  engine.answer("process.hookEnv", "process.hookEnv");
  engine.answer("process.spawn", "process.spawn, the server ready, then stopped by /stop");
  await engine.raise("classic.SessionStart", eventOf("classic.SessionStart, the session resumed"));
  await settle();
}

export async function pull(engine: Engine, pulled: CallName): Promise<void> {
  engine.answer("http.fetch /commands", pulled);
  engine.tick();
  await settle();
}

export const COMMENT = "16327cd5-aec0-48d6-8720-7627ac96265f";

/** The words of the recorded comment, which its worker is given and the main loop told. */
export const COMMENT_PROMPT =
  "A comment from spot's page on README.md, line 3:\n\nWhy does this line say 41?";

export const NEXT = "5b0c1e7e-1f6a-4a3f-9d3e-2c1b0a9f8e7d";

export const NEXT_COMMENT = {
  id: NEXT,
  command: "comment",
  params: { path: "README.md", start: 5, end: 5, comment: "And this one?" },
};

export const WORKER = "ad39d4618642b2225";

export function chooseModel(engine: Engine, chosen: { model?: string } = {}): void {
  engine.answerWith("http.fetch /model", "http.fetch, the commands, none", {
    text: JSON.stringify(chosen),
  });
}

export async function pullCommands(engine: Engine, commands: unknown[]): Promise<void> {
  engine.answerWith("http.fetch /commands", "http.fetch, the commands, none", {
    text: JSON.stringify(commands),
  });
  engine.tick();
  await settle();
}

export async function commentWorking(engine: Engine): Promise<void> {
  chooseModel(engine);
  engine.answer("agent.spawn", "agent.spawn, a worker started");
  await pull(engine, "http.fetch, the commands, a comment");
}
