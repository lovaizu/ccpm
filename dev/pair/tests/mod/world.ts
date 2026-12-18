// What every case of pairbell shares: the engine beneath the mod as one conversation sees it. Each
// script that pairbell runs prints what the case gave it, each child that pairbell spawns is
// driven by the case, and each call of the mod on the engine is kept for the case to read. Nothing
// here waits in real time: the kit's clock moves only as a case moves it.
import { mock } from "claude-code/testing";
import type { AgentSpawnResult, On } from "claude-code";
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
export const GLANCE_LINE = (name: string, stage: string, minutesInStage: number) =>
  JSON.stringify({ name, stage, minutesInStage });
export const PIECE_LINE = (repository: string, branch: string) =>
  JSON.stringify({ repository, branch });

export type Run = { script: string; args: string[]; stdin: string | undefined };

export function worldOf($: Engine, on: On, primed: Record<string, unknown> = {}) {
  const clock = mock.clock(on);
  const session = mock.session(on);
  const runs: Run[] = [];
  const children: Child[] = [];
  const spawns: { subagentType: string; prompt: string; name?: string | undefined }[] = [];
  const sends: { to: string; text: string }[] = [];
  const tools: string[] = [];
  const agents: {
    name: string;
    model?: string;
    tools?: readonly string[];
    disallowedTools?: readonly string[];
    permissionMode?: string;
    prompt: string;
  }[] = [];
  const states: { key: string; value: unknown; lasts?: string }[] = [];
  const printed = printing();
  const world = {
    clock,
    session,
    runs,
    children,
    spawns,
    sends,
    tools,
    agents,
    states,
    /** The rows that the conversation holds under a name, as `$.session.messages({ name })` lists them. */
    rows: [] as { name: string; data: unknown; uuid: string }[],
    spawnAnswer: (): Promise<AgentSpawnResult> | AgentSpawnResult => ({
      model: "sonnet",
      agentId: `agent-${spawns.length}`,
    }),
    sendAnswer: (): Promise<void> | void => undefined,
    /** What a script prints, by `key` "script noun verb ...": `print` at its next runs, `always` at every run after. */
    print: printed.print,
    always: printed.always,
    fail: printed.fail,
    /** `/pair:up` typed, and what it started settled. */
    up: async () => {
      await $.skill.prompt(skillOf("up"));
      await clock.settle();
    },
    ranOf: (key: string): Run[] =>
      runs.filter((run) => [run.script, ...run.args].join(" ") === key),
    lastWait: (): Child | undefined => children.find((child) => child.argv.includes("wait")),
  };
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
  on("agent.register", (_$, e) => {
    agents.push(e);
    return { value: { agent: `pair:${e.name}` } };
  });
  on("tool.register", (_$, e) => {
    tools.push(e.name);
    return { value: { tool: `mcp__pair__${e.name}` } };
  });
  on("agent.spawn", async (_$, e) => {
    console.log("SPAWNEV", JSON.stringify(e));
    spawns.push({ subagentType: e.subagentType, prompt: e.prompt, name: e.name });
    return await world.spawnAnswer();
  });
  on("session.send", async (_$, e) => {
    sends.push({ to: e.to, text: e.text });
    await world.sendAnswer();
    return { isDelivered: true } as const;
  });
  on("state.get", { plugin: "pair" }, (_$, e, next) =>
    e.key in primed ? { value: { value: primed[e.key], version: 1 } } : next(e),
  );
  on("state.set", { plugin: "pair" }, (_$, e, next) => {
    states.push({ key: e.key, value: e.value, lasts: e.lasts });
    return next(e);
  });
  on("session.messages", () => ({ value: world.rows }));
  on("skill.prompt", (_$, e) => ({ text: e.text }));
  on("session.start", (_$, e) => ({ cwd: e.cwd }));
  on("turn.start", (_$, e) => ({ turnId: e.turnId }));
  on("turn.complete", (_$, e) => ({ text: e.answer }));
  on("agent.report", (_$, e) => ({ text: e.text }));
  on("tool.run", () => ({ result: "bottom" }));
  on("tool.call", () => ({ result: "bottom" }));
  on("classic.Stop", () => ({}));
  return world;
}

export type World = ReturnType<typeof worldOf>;

export function skillOf(skill: string, pluginName = "pair") {
  return { skill, pluginName, text: "" };
}

/** Each text of a drawing, in order, whole. */
export function textsOf(element: unknown): string[] {
  if (typeof element === "string") return [element];
  const children =
    typeof element === "object" && element !== null && "children" in element
      ? element.children
      : [];
  return Array.isArray(children) ? children.flatMap(textsOf) : [];
}

/** The band over the prompt as the terminal draws it. */
export function bandOf($: Engine) {
  return $.ui.render({
    surface: "terminal",
    component: "AbovePrompt",
    requestId: "band",
    plugin: "pair",
    props: { hasSurvey: false },
  });
}
