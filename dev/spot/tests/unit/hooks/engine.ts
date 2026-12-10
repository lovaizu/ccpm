// The double of Claude Code's engine that spot's mod runs in: an `on` that takes the mod's hooks,
// which a test raises with the events that a real session raised, and a `$` whose every call gives
// what the real engine gave, each from a record of recorded/claude-code-2.1.334.json, of
// recorded/claude-code-2.1.337.json for a question to choose, or of
// recorded/claude-code-2.1.341.json for a permission request and a prompt submitted from inside an
// agent.report hook, or of recorded/claude-code-2.1.341-stop.json for a turn aborted and a subagent
// stopped, each saying how it was recorded, or with a field of the case's own where its Given names
// it. A call that the test gave no answer fails, naming the call, so that a body that calls the
// engine once too often shows it.
import type { EngineInterface, Register } from "claude-code";
import recorded from "./recorded/claude-code-2.1.334.json";
import asked from "./recorded/claude-code-2.1.337.json";
import permitted from "./recorded/claude-code-2.1.341.json";
import stopped from "./recorded/claude-code-2.1.341-stop.json";

// The events, what `next` gave the hooks, and the calls' answers, of every record.
const events = { ...recorded.events, ...asked.events, ...permitted.events };
const nexts = { ...recorded.next, ...asked.next, ...permitted.next };
const answers = { ...recorded.calls, ...permitted.calls, ...stopped.calls };

/** A call that spot made on `$`, by its noun and verb, with what it was given. */
type Call = { call: string; args: unknown[] };

type Answer =
  | { result: unknown }
  | { error: { name: string; message: string } }
  | { chunks: unknown[]; done?: unknown; error?: { name: string; message: string } };

/** The name of a recorded call's answer. */
export type CallName = keyof typeof answers;
/** The name of a recorded event. */
export type EventName = keyof typeof events;

/**
 * Gives the event `name` as the real session raised it, with `more` in it, as where a case's Given
 * names a field of its own, such as a turn's answer or the turn it ties to; what the engine answers
 * always comes from a record as it is.
 */
export function eventOf(name: EventName, more: Record<string, unknown> = {}): any {
  return { ...structuredClone(events[name]), ...more };
}

/** Gives what `next` gave the hook of the event `name` in the real session. */
export function nextOf(name: keyof typeof nexts): any {
  return structuredClone(nexts[name]);
}

/** Gives the value of the recorded call `name`, as the caller of `$` gets it. */
export function resultOf(name: CallName): any {
  return structuredClone((answers[name] as { result: unknown }).result);
}

// The error that the engine rejects a call with, by the record: an Error named HooksError.
function errorOf(error: { name: string; message: string }): Error {
  return Object.assign(new Error(error.message), { name: error.name });
}

// Which answers a call takes, by its noun and verb and what tells its calls apart: the command of
// process.run, the script that bun runs, the path that http.fetch asks, or the variable that
// env.get reads.
function routeOf(call: string, args: unknown[]): string {
  if (call === "env.get") return `env.get ${args[0] as string}`;
  if (call === "process.run") {
    const argv = args[0] as string[];
    const script = argv[0] === "bun" ? argv[1]?.match(/scripts\/\w+\.ts$/)?.[0] : undefined;
    return `process.run ${script ?? argv[0]}`;
  }
  if (call === "http.fetch") return `http.fetch ${new URL(args[0] as string).pathname}`;
  return call;
}

/** The engine as a test drives it. */
export type Engine = {
  /** The engine interface that spot's hooks get. */
  $: EngineInterface;
  /** Each call that spot made on `$`, in order. */
  calls: Call[];
  /**
   * Has the next calls of `route` answer with the recorded `names`, one each, in order, before the
   * answer that `always` gave. `route` is the call's noun and verb, such as `model.fork`, then, for
   * process.run, the command or `scripts/<script>.ts`, for http.fetch, the path, such as
   * `http.fetch /results`, and for env.get, the variable, such as `env.get SANDBOX_NAME`.
   */
  answer: (route: string, ...names: CallName[]) => void;
  /**
   * Has the next call of `route` answer with the recorded `name`, with the fields of `more` in its
   * value in place of the record's, as where a case's Given names what the real thing never gave,
   * such as output of GitHub CLI that names no pull request.
   */
  answerWith: (route: string, name: CallName, more: Record<string, unknown>) => void;
  /** Has every call of `route` that no `answer` is left for answer with the recorded `name`. */
  always: (route: string, name: CallName) => void;
  /**
   * Raises the event `name`, or, for tool.run and tool.call, `<event> <tool>`, with `e`, and gives
   * what spot's hook gave; `next(e)` gives what `next` returns, or else the event as the hook
   * passed it on.
   */
  raise: (name: string, e: unknown, next?: (e: unknown) => unknown) => Promise<unknown>;
  /** Runs, once, each timer that `$.clock.every` set and that wasn't cancelled. */
  tick: () => void;
  /** Gives each call of `call`'s arguments, in order. */
  argsOf: (call: string) => unknown[][];
  /**
   * Runs `act` as each call of `route` comes, before it's answered, as where the session raises an
   * event while spot waits for the call, such as a turn that starts before a submission resolves.
   */
  during: (route: string, act: () => Promise<unknown> | unknown) => void;
  /**
   * Ends each process that `$.process.spawn` started from a record of a server that ran until it
   * was stopped, as its stop does, with how the record says it ended.
   */
  stopProcesses: () => void;
};

/** Lets every task that the hooks left running settle, as the double answers each call at once. */
export async function settle(): Promise<void> {
  for (let round = 0; round < 1000; round++) await Promise.resolve();
}

/** Gives the engine, with spot's mod registered on it. */
export function engineFor(register: Register): Engine {
  const hooks = new Map<string, (...args: any[]) => unknown>();
  const calls: Call[] = [];
  const once = new Map<string, Array<{ name: CallName; more?: Record<string, unknown> }>>();
  const fallback = new Map<string, CallName>();
  const timers = new Set<() => void>();
  const acts = new Map<string, () => Promise<unknown> | unknown>();
  const running = new Set<() => void>();
  // The events whose hooks run now, as Claude Code refuses some calls made from inside them.
  const holding: string[] = [];

  function answerOf(call: string, args: unknown[]): { name: CallName; answer: Answer } {
    calls.push({ call, args });
    const route = routeOf(call, args);
    const { name, more } = once.get(route)?.shift() ?? { name: fallback.get(route) };
    if (name === undefined) throw new Error(`the engine's double has no answer for ${route}`);
    const answer = structuredClone(answers[name]) as Answer;
    if (more !== undefined && "result" in answer) {
      answer.result = { ...(answer.result as Record<string, unknown>), ...more };
    }
    return { name, answer };
  }

  async function respond(call: string, ...args: unknown[]): Promise<unknown> {
    const { answer } = answerOf(call, args);
    await acts.get(routeOf(call, args))?.();
    if ("error" in answer && answer.error !== undefined) throw errorOf(answer.error);
    // A record holds null where the engine gave nothing, as JSON holds no undefined.
    return (answer as { result: unknown }).result ?? undefined;
  }

  // Claude Code 2.1.341 refuses a prompt submitted while an agent.report hook runs, as its turn
  // would wait on the hook.
  function submit(request: unknown): Promise<unknown> {
    if (!holding.includes("agent.report")) return respond("prompt.submit", request);
    calls.push({ call: "prompt.submit", args: [request] });
    const refused = answers["prompt.submit, called from an agent.report hook"];
    return Promise.reject(errorOf(refused.error));
  }

  const spawn = (request: unknown) => {
    const { name, answer } = answerOf("process.spawn", [request]);
    const { chunks, done, error } = answer as Extract<Answer, { chunks: unknown[] }>;
    // A record of a server that ran until it was stopped ends only once the test stops it.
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

  const $ = {
    plugin: { root: "/work/plugins/spot" },
    tool: { register: (tool: unknown) => respond("tool.register", tool) },
    process: {
      // A call keeps the arguments that spot gave, and no more, so that a case reads each as given.
      run: (...args: unknown[]) => respond("process.run", ...args),
      spawn,
      hookEnv: () => respond("process.hookEnv"),
    },
    http: {
      fetch: (...args: unknown[]) => respond("http.fetch", ...args),
    },
    env: { get: (name: unknown) => respond("env.get", name) },
    ui: { toast: (text: unknown) => void respond("ui.toast", text) },
    model: {
      fork: (request: unknown) => respond("model.fork", request),
      complete: (request: unknown) => respond("model.complete", request),
    },
    prompt: { submit },
    command: { run: (request: unknown) => respond("command.run", request) },
    agent: {
      spawn: (request: unknown) => respond("agent.spawn", request),
      call: (request: unknown) => respond("agent.call", request),
    },
    turn: { abort: (request: unknown) => respond("turn.abort", request) },
    session: { usage: () => respond("session.usage") },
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
    },
  } as unknown as EngineInterface;

  const on = (name: string, ...rest: any[]) => {
    const hook = rest.pop();
    hooks.set(rest.length > 0 ? `${name} ${rest[0].tool}` : name, hook);
  };
  register(on as never, {});

  return {
    $,
    calls,
    answer: (route, ...names) =>
      once.set(route, [...(once.get(route) ?? []), ...names.map((name) => ({ name }))]),
    answerWith: (route, name, more) =>
      once.set(route, [...(once.get(route) ?? []), { name, more }]),
    always: (route, name) => fallback.set(route, name),
    raise: async (name, e, next = (given) => given) => {
      const hook = hooks.get(name);
      if (hook === undefined) throw new Error(`spot's mod has no hook on ${name}`);
      holding.push(name);
      try {
        return await hook($, e, async (given: unknown) => next(given));
      } finally {
        holding.splice(holding.indexOf(name), 1);
      }
    },
    tick: () => {
      for (const run of timers) run();
    },
    argsOf: (call) => calls.filter((each) => each.call === call).map((each) => each.args),
    during: (route, act) => acts.set(route, act),
    stopProcesses: () => {
      for (const stop of running) stop();
      running.clear();
    },
  };
}
