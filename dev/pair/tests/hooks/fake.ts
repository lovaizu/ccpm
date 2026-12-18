// The engine as pairbell's modules meet it in a case that needs what Claude Code's test kit can't
// give, an agent's id: each call is kept for the case to read and answers what the case set, and
// the clock moves only as the case moves it. Each member is what the modules call, no more.
import { childOf, printing, type Child } from "../mod/child";

type Timer = { at: number; run: () => void; every?: number; isCancelled: boolean };

export type Run = {
  argv: readonly string[];
  script: string;
  args: string[];
  stdin: string | undefined;
};

/** Microtasks alone settle what a call leaves under way, as the double answers each call at once. */
async function flush(): Promise<void> {
  for (let round = 0; round < 200; round++) await Promise.resolve();
}

export function fakeEngine() {
  let time = 0;
  const timers: Timer[] = [];
  const state = new Map<string, unknown>();
  const printed = printing();
  const fake = {
    /** Each call that the modules made on the engine, in order. */
    log: [] as string[],
    runs: [] as Run[],
    children: [] as Child[],
    spawns: [] as { subagentType: string; prompt: string; name: string | undefined }[],
    sends: [] as { to: unknown; text: string }[],
    appended: [] as { message: Record<string, unknown> }[],
    toasts: [] as string[],
    registeredAgents: [] as Record<string, unknown>[],
    registeredTools: [] as string[],
    writes: [] as { key: string; value: unknown; lasts: string | undefined }[],
    rows: [] as { name: string; data: unknown }[],
    commandFailure: undefined as Error | undefined,
    spawnAnswer: (): unknown => ({ model: "sonnet", agentId: `agent-${fake.spawns.length}` }),
    sendAnswer: (): Promise<unknown> | unknown => ({ isDelivered: true }),
    appendAnswer: (): { deny?: string } => ({}),
    state,
    /** What a script prints, by `key` "script noun verb ...": `print` at its next runs, `printAlways` at every run after. */
    print: printed.print,
    printAlways: printed.always,
    fail: printed.fail,
    ranOf: (key: string): Run[] =>
      fake.runs.filter((run) => [run.script, ...run.args].join(" ") === key),
    advance: async (ms: number): Promise<void> => {
      const until = time + ms;
      await flush();
      for (;;) {
        const due = timers
          .filter((timer) => !timer.isCancelled && timer.at <= until)
          .sort((a, b) => a.at - b.at)[0];
        if (due === undefined) break;
        time = due.at;
        if (due.every === undefined) timers.splice(timers.indexOf(due), 1);
        else due.at += due.every;
        due.run();
        await flush();
      }
      time = until;
      await flush();
    },
    settle: flush,
  };
  const timer = (ms: number, run: () => void, every?: number) => {
    const made: Timer = {
      at: time + ms,
      run,
      isCancelled: false,
      ...(every === undefined ? {} : { every }),
    };
    timers.push(made);
    return {
      cancel: () => {
        made.isCancelled = true;
      },
    };
  };
  const engine = {
    plugin: { name: "pair", root: "/p" },
    clock: {
      now: () => Promise.resolve(time),
      sleep: (ms: number) => new Promise<void>((resolve) => void timer(ms, resolve)),
      after: (ms: number, run: () => void) => timer(ms, run),
      every: (ms: number, run: () => void) => timer(ms, run, ms),
    },
    state: {
      get: (ref: { key: string }) => Promise.resolve({ value: state.get(ref.key), version: 1 }),
      set: (ref: { key: string }, value: unknown, options?: { lasts?: string }) => {
        state.set(ref.key, value);
        fake.writes.push({ key: ref.key, value, lasts: options?.lasts });
        return Promise.resolve({});
      },
    },
    process: {
      hookEnv: () => Promise.resolve({ CLAUDE_PLUGIN_DATA: "/data" }),
      run: (argv: readonly string[], init?: { stdin?: string }) => {
        const [, path = "", ...args] = argv;
        const script = path.split("/").pop() ?? "";
        fake.runs.push({ argv, script, args, stdin: init?.stdin });
        fake.log.push(`run ${[script, ...args].join(" ")}`);
        const key = [script, ...args].join(" ");
        const answer = printed.answer(key);
        return Promise.resolve({
          exitCode: answer?.exitCode ?? 0,
          stdout: answer?.stdout ?? "",
          stderr: answer?.stderr ?? "",
          isStdoutTruncated: false,
          isStderrTruncated: false,
        });
      },
      spawn: (request: { argv: readonly string[]; env?: Record<string, string> }) => {
        const made = childOf(request.argv, request.env);
        fake.children.push(made.child);
        fake.log.push(
          `spawn ${[request.argv[1]?.split("/").pop(), ...request.argv.slice(2)].join(" ")}`,
        );
        const stream = made.run();
        return Object.assign(stream, {
          return: (value: unknown) => {
            made.child.terminate();
            return Promise.resolve({ done: true, value });
          },
        });
      },
    },
    agent: {
      register: (spec: Record<string, unknown>) => {
        fake.registeredAgents.push(spec);
        fake.log.push("agent.register");
        return Promise.resolve({ agent: `pair:${String(spec["name"])}` });
      },
      spawn: async (input: { subagentType: string; prompt: string; name?: string }) => {
        fake.spawns.push({
          subagentType: input.subagentType,
          prompt: input.prompt,
          name: input.name,
        });
        return await Promise.resolve(fake.spawnAnswer());
      },
    },
    tool: {
      register: (spec: { name: string }) => {
        fake.registeredTools.push(spec.name);
        fake.log.push("tool.register");
        return Promise.resolve({ tool: spec.name });
      },
    },
    session: {
      send: async (input: { to: unknown; text: string }) => {
        fake.sends.push(input);
        return await fake.sendAnswer();
      },
      append: (input: { message: Record<string, unknown> }) => {
        const answer = fake.appendAnswer();
        if (answer.deny === undefined) fake.appended.push(input);
        return Promise.resolve(answer);
      },
      messages: () => Promise.resolve(fake.rows),
    },
    ui: {
      toast: (text: string) => {
        fake.log.push("ui.toast");
        fake.toasts.push(text);
      },
    },
  };
  return Object.assign(fake, { engine });
}

export type Fake = ReturnType<typeof fakeEngine>;
