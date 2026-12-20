// What every case of bell shares: the engine beneath the mod as one conversation sees it. Each
// script that bell runs prints what the case gave it, each child that bell spawns is
// driven by the case, and each call of the mod on the engine is kept for the case to read. Nothing
// here waits in real time: the kit's clock moves only as a case moves it.
import { mock } from "claude-code/testing";
import type { On } from "claude-code";
import type { Engine } from "claude-code/testing";
import { childOf, printing, type Child } from "./child";

export const POINT_LINE = (id: string, text = "Merge the pull request?\n1. Yes\n2. No") =>
  JSON.stringify({
    id,
    piece: { repository: "o/r", branch: "feat-x" },
    text,
    said: ["It is ready.", "Nothing else is left."],
  });
export const NOTICE_LINE = (id: string) => JSON.stringify({ id, kind: "turn", trouble: false });
export const TURN_LINE = (state: string, ends = 0) => JSON.stringify({ state, ends });
export const PIECE_LINE = (repository: string, branch: string) =>
  JSON.stringify({ repository, branch });

export type Run = { script: string; args: string[]; stdin: string | undefined };

export function worldOf($: Engine, on: On, primed: Record<string, unknown> = {}) {
  const clock = mock.clock(on);
  const session = mock.session(on);
  const runs: Run[] = [];
  const children: Child[] = [];
  const tools: string[] = [];
  const deferrals: unknown[] = [];
  const states: { key: string; value: unknown; lasts?: string }[] = [];
  const printed = printing();
  const world = {
    clock,
    session,
    runs,
    children,
    tools,
    deferrals,
    states,
    /** What a script prints, by `key` "script noun verb ...": `print` at its next runs, `always` at every run after. */
    print: printed.print,
    always: printed.always,
    fail: printed.fail,
    /** The `language` of Claude Code's settings, which a case sets before the mod reads it; none reads as English. */
    language: undefined as unknown,
    /** The `env` of the settings that the session runs under, as `--settings` gives it. */
    env: undefined as Record<string, string> | undefined,
    /** The agents that the session started, as `$.agent.list()` gives them. */
    agents: [] as { id: string; name?: string }[],
    /** `/pair:up` typed, and what it started settled. */
    up: async () => {
      await $.skill.prompt(skillOf("up"));
      await clock.settle();
    },
    ranOf: (key: string): Run[] =>
      runs.filter((run) => [run.script, ...run.args].join(" ") === key),
    lastWait: (): Child | undefined => children.find((child) => child.argv.includes("wait")),
  };
  on("settings.read", (_$, e) => {
    const all = {
      ...(world.language === undefined ? {} : { language: world.language }),
      ...(world.env === undefined ? {} : { env: world.env }),
    };
    return { value: e.key === undefined ? all : Reflect.get(all, e.key) };
  });
  on("session.send", () => ({ isDelivered: true }));
  on("agent.list", () => ({ value: world.agents }));
  on("process.hookEnv", () => ({ value: { CLAUDE_PLUGIN_DATA: "/data" } }));
  on("process.run", (_$, e) => {
    const [, path = "", ...args] = e.argv;
    const script = path.split("/").pop() ?? "";
    runs.push({ script, args, stdin: e.init?.stdin });
    const key = [script, ...args].join(" ");
    const answer = printed.answer(key);
    return {
      value: {
        exitCode: answer?.exitCode ?? 0,
        stdout: answer?.stdout ?? "",
        stderr: answer?.stderr ?? "",
        isStdoutTruncated: false,
        isStderrTruncated: false,
      },
    };
  });
  on("process.spawn", async function* spawned(_$, e) {
    const made = childOf(e.argv, e.env);
    children.push(made.child);
    return { value: yield* made.run() };
  });
  on("tool.register", (_$, e) => {
    tools.push(e.name);
    deferrals.push(e.isDeferred);
    return { value: { tool: `mcp__pair__${e.name}` } };
  });
  on("state.get", { plugin: "pair" }, (_$, e, next) =>
    e.key in primed ? { value: { value: primed[e.key], version: 1 } } : next(e),
  );
  on("state.set", { plugin: "pair" }, (_$, e, next) => {
    states.push({ key: e.key, value: e.value, lasts: e.lasts });
    return next(e);
  });
  on("session.cwd", () => ({ value: "/work" }));
  on("skill.prompt", (_$, e) => ({ text: e.text }));
  on("session.start", (_$, e) => ({ cwd: e.cwd }));
  on("turn.start", (_$, e) => ({ turnId: e.turnId }));
  on("turn.complete", (_$, e) => ({ text: e.answer }));
  on("tool.run", () => ({ result: "bottom" }));
  on("tool.call", () => ({ result: "bottom" }));
  on("classic.Stop", () => ({}));
  return world;
}

export type World = ReturnType<typeof worldOf>;

export function skillOf(skill: string, pluginName = "pair") {
  return { skill, pluginName, text: "" };
}

export function textsOf(element: unknown): string[] {
  if (typeof element === "string") return [element];
  const children =
    typeof element === "object" && element !== null && "children" in element
      ? element.children
      : [];
  return Array.isArray(children) ? children.flatMap(textsOf) : [];
}
