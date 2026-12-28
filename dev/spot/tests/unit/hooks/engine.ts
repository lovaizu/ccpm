import type { Register } from "claude-code";
import * as v from "valibot";
import recorded from "./recorded/claude-code-2.1.334.json";
import permitted from "./recorded/claude-code-2.1.341.json";
import stopped from "./recorded/claude-code-2.1.341-stop.json";
import worked from "./recorded/claude-code-2.1.345.json";
import translated from "./recorded/claude-code-2.1.358.json";
import switched from "./recorded/claude-code-2.1.358-sessions.json";

const events = {
  ...recorded.events,
  ...permitted.events,
  ...worked.events,
  ...switched.events,
};
const nexts = { ...recorded.next, ...permitted.next };
const answers = {
  ...recorded.calls,
  ...permitted.calls,
  ...stopped.calls,
  ...worked.calls,
  ...translated.calls,
  ...switched.calls,
};

type Call = { call: string; args: unknown[] };

const Matcher = v.object({ tool: v.string() });

type Answer =
  | { result: unknown }
  | { error: { name: string; message: string } }
  | { chunks: unknown[]; done?: unknown; error?: { name: string; message: string } }
  | { chunks: unknown[]; result: unknown };

export type CallName = keyof typeof answers;
export type EventName = keyof typeof events;
type ResultName = {
  [Name in CallName]: (typeof answers)[Name] extends { result: unknown } ? Name : never;
}[CallName];

export function eventOf<Name extends EventName>(name: Name, more: Record<string, unknown> = {}) {
  return { ...structuredClone(events[name]), ...more };
}

export function nextOf<Name extends keyof typeof nexts>(name: Name) {
  return structuredClone(nexts[name]);
}

export function resultOf<Name extends ResultName>(name: Name): (typeof answers)[Name]["result"] {
  return structuredClone(answers[name].result);
}

function errorOf(error: { name: string; message: string }): Error {
  return Object.assign(new Error(error.message), { name: error.name });
}

function routeOf(call: string, args: unknown[]): string {
  if (call === "env.get") return `env.get ${String(args[0])}`;
  if (call === "http.fetch") return `http.fetch ${new URL(String(args[0])).pathname}`;
  return call;
}

export type Engine = ReturnType<typeof engineFor>;

export async function settle(): Promise<void> {
  for (let round = 0; round < 1000; round++) await Promise.resolve();
}

export function engineFor(register: Register) {
  const hooks = new Map<string, (...args: unknown[]) => unknown>();
  const calls: Call[] = [];
  const once = new Map<string, Array<{ name: CallName; more?: Record<string, unknown> }>>();
  const fallback = new Map<string, CallName>();
  const timers = new Set<() => void>();
  const acts = new Map<string, () => Promise<unknown> | unknown>();
  const running = new Set<() => void>();
  const later = new Set<() => void>();

  function answerOf(call: string, args: unknown[]): { name: CallName; answer: Answer } {
    calls.push({ call, args });
    const route = routeOf(call, args);
    const { name, more } = once.get(route)?.shift() ?? { name: fallback.get(route) };
    if (name === undefined) throw new Error(`the engine's double has no answer for ${route}`);
    const answer: Answer = structuredClone(answers[name]);
    if (more !== undefined && "result" in answer) {
      answer.result = { ...v.parse(v.record(v.string(), v.unknown()), answer.result), ...more };
    }
    return { name, answer };
  }

  async function respond(call: string, ...args: unknown[]): Promise<unknown> {
    const { answer } = answerOf(call, args);
    await acts.get(routeOf(call, args))?.();
    if ("error" in answer && answer.error !== undefined) throw errorOf(answer.error);
    return "result" in answer ? (answer.result ?? undefined) : undefined;
  }

  const spawn = (request: unknown) => {
    const { name, answer } = answerOf("process.spawn", [request]);
    if (!("chunks" in answer)) throw new Error(`${name} holds no process's output`);
    const { chunks, done, error } = { done: undefined, error: undefined, ...answer };
    const stopped = name.includes("then stopped")
      ? new Promise<void>((resolve) => running.add(resolve))
      : Promise.resolve();
    return (async function* () {
      if (error !== undefined) throw errorOf(error);
      for (const chunk of chunks) yield chunk;
      await stopped;
      return done;
    })();
  };

  const stream = (request: unknown) => {
    const { name, answer } = answerOf("model.stream", [request]);
    if (!("chunks" in answer && "result" in answer)) throw new Error(`${name} holds no reply`);
    const { chunks, result } = answer;
    const ended = Promise.withResolvers<unknown>();
    const pieces = (async function* () {
      for (const chunk of chunks) yield chunk;
      await acts.get("model.stream")?.();
      ended.resolve(result);
    })();
    return Object.assign(pieces, { result: ended.promise });
  };

  const $ = {
    plugin: { root: "/work/plugins/spot" },
    tool: { register: (tool: unknown) => respond("tool.register", tool) },
    process: {
      spawn,
      hookEnv: () => respond("process.hookEnv"),
    },
    http: {
      fetch: (...args: unknown[]) => respond("http.fetch", ...args),
    },
    env: { get: (name: unknown) => respond("env.get", name) },
    ui: { toast: (text: unknown) => void respond("ui.toast", text) },
    model: { stream },
    command: { run: (request: unknown) => respond("command.run", request) },
    agent: {
      spawn: (request: unknown) => respond("agent.spawn", request),
      call: (request: unknown) => respond("agent.call", request),
    },
    session: {
      id: () => respond("session.id"),
      usage: () => respond("session.usage"),
      send: (request: unknown) => respond("session.send", request),
      append: (request: unknown) => respond("session.append", request),
    },
    store: {
      get: (key: unknown) => respond("store.get", key),
      set: (key: unknown, value: unknown) => respond("store.set", key, value),
      delete: (key: unknown) => respond("store.delete", key),
    },
    clock: {
      every: (ms: unknown, run: () => void) => {
        calls.push({ call: "clock.every", args: [ms] });
        timers.add(run);
        return { cancel: () => timers.delete(run) };
      },
      after: (ms: unknown, run: () => void) => {
        calls.push({ call: "clock.after", args: [ms] });
        later.add(run);
        return { cancel: () => later.delete(run) };
      },
    },
  };

  const on = (name: string, ...rest: unknown[]) => {
    const hook = v.parse(v.function(), rest.pop());
    const [matcher] = rest;
    const matched = matcher === undefined ? "" : ` ${v.parse(Matcher, matcher).tool}`;
    hooks.set(`${name}${matched}`, hook);
    return { catch: () => {} };
  };
  register(on, {});

  const stopProcesses = () => {
    for (const stop of running) stop();
    running.clear();
  };

  return {
    $,
    calls,
    answer: (route: string, ...names: CallName[]): void => {
      once.set(route, [...(once.get(route) ?? []), ...names.map((name) => ({ name }))]);
    },
    answerWith: (route: string, name: CallName, more: Record<string, unknown>): void => {
      once.set(route, [...(once.get(route) ?? []), { name, more }]);
    },
    always: (route: string, name: CallName): void => {
      fallback.set(route, name);
    },
    raise: async (
      name: string,
      e: unknown,
      next: (e: unknown) => unknown = (given) => given,
    ): Promise<unknown> => {
      const hook = hooks.get(name);
      if (hook === undefined) throw new Error(`spot's mod has no hook on ${name}`);
      return hook($, e, async (given: unknown) => next(given));
    },
    tick: () => {
      for (const run of timers) run();
    },
    elapse: () => {
      const due = [...later];
      later.clear();
      for (const run of due) run();
    },
    argsOf: (call: string): unknown[][] =>
      calls.filter((each) => each.call === call).map((each) => each.args),
    during: (route: string, act: () => Promise<unknown> | unknown): void => {
      acts.set(route, act);
    },
    stopProcesses,
    exit: async (): Promise<void> => {
      stopProcesses();
      await settle();
      await hooks.get("session.end")?.(
        $,
        eventOf("session.end, /exit"),
        async (given: unknown) => given,
      );
      await settle();
    },
  };
}
