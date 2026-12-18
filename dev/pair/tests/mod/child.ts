// One child that pairbell spawns, as a case drives it: it prints to the child's output, ends it, and
// asks whether pairbell ended it before it ended itself.
import type { ProcessSpawnChunk, ProcessSpawnResult } from "claude-code";

/** One child that pairbell spawned, which the case prints to and ends, and asks whether pairbell ended. */
export type Child = {
  argv: readonly string[];
  env: Record<string, string> | undefined;
  isEndedByMod: () => boolean;
  print: (text: string) => void;
  say: (text: string) => void;
  end: (code: number) => void;
  /** What Claude Code does when the module leaves the stream: it ends the child. */
  terminate: () => void;
};

export function childOf(argv: readonly string[], env: Record<string, string> | undefined) {
  const chunks: ProcessSpawnChunk[] = [];
  let result: ProcessSpawnResult | undefined;
  let isDone = false;
  let isEnded = false;
  let isTerminated = false;
  let wake: (() => void) | undefined;
  const child: Child = {
    argv,
    env,
    isEndedByMod: () => isEnded,
    print: (text) => {
      chunks.push({ stream: "stdout", text });
      wake?.();
    },
    say: (text) => {
      chunks.push({ stream: "stderr", text });
      wake?.();
    },
    terminate: () => {
      isTerminated = true;
      wake?.();
    },
    end: (code) => {
      result = { code, signal: null };
      wake?.();
    },
  };
  async function* run(): AsyncGenerator<ProcessSpawnChunk, ProcessSpawnResult> {
    try {
      for (;;) {
        const chunk = chunks.shift();
        if (isTerminated) {
          isEnded = true;
          return { code: null, signal: "SIGTERM" };
        }
        if (chunk !== undefined) {
          yield chunk;
        } else if (result !== undefined) {
          isDone = true;
          return result;
        } else {
          await new Promise<void>((resolve) => {
            wake = resolve;
          });
        }
      }
    } finally {
      isEnded = !isDone;
    }
  }
  return { child, run };
}

export type Answer = { exitCode: number; stdout: string; stderr: string };

/** What each script prints in a case: the ones queued for its next runs, then the one for every run. */
export function printing() {
  const queued = new Map<string, Answer[]>();
  const always = new Map<string, Answer>();
  return {
    print: (key: string, ...stdouts: string[]) => {
      queued.set(key, [
        ...(queued.get(key) ?? []),
        ...stdouts.map((stdout) => ({ exitCode: 0, stdout, stderr: "" })),
      ]);
    },
    always: (key: string, stdout: string) => {
      always.set(key, { exitCode: 0, stdout, stderr: "" });
    },
    fail: (key: string, exitCode: number, stderr: string) => {
      always.set(key, { exitCode, stdout: "", stderr });
    },
    answer: (key: string): Answer | undefined => queued.get(key)?.shift() ?? always.get(key),
  };
}
