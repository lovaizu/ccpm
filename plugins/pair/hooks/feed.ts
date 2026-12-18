// How a script that runs for as long as pair's conversation is kept running, and what each of its
// lines and its ends becomes.
import type { Engine } from "./kinds";
import type { Command } from "./scripts";

// Far below what a user notices of a late notice, far above a crash loop that would spend the computer.
export const RESPAWN_MS = 2000;

export type Ended = { code: number; said: string };

export type Feed = {
  command: () => Promise<Command>;
  onLine: (line: string) => Promise<void>;
  onTrouble: (ended: Ended) => Promise<void>;
};

export type Feeding = {
  stop: () => void;
  restart: () => void;
};

const NO_RESULT = { code: null, signal: null };

function reasonOf(error: unknown): Ended {
  return { code: 1, said: error instanceof Error ? error.message : String(error) };
}

export function feeding($: Engine, feed: Feed): Feeding {
  let isStopped = false;
  let isRestarting = false;
  let cancel: (() => void) | undefined;
  let lastTrouble: string | undefined;

  async function trouble(ended: Ended): Promise<void> {
    if (ended.said === lastTrouble) return;
    lastTrouble = ended.said;
    await feed.onTrouble(ended);
  }

  // One child's life: its lines as their newlines come, and how it ended.
  async function runChild(command: Command): Promise<{ lines: number; ended: Ended }> {
    const stream = $.process.spawn({ argv: command.argv, env: command.env });
    const cancelled = new Promise<"cancelled">((resolve) => {
      cancel = () => resolve("cancelled");
    });
    let printed = "";
    let said = "";
    let lines = 0;
    let code: number | null = null;
    for (;;) {
      const next = await Promise.race([stream.next(), cancelled]);
      if (next === "cancelled") {
        void stream.return(NO_RESULT);
        break;
      }
      if (next.done === true) {
        code = next.value.code;
        break;
      }
      if (next.value.stream === "stderr") {
        said += next.value.text;
        continue;
      }
      printed += next.value.text;
      for (let end = printed.indexOf("\n"); end >= 0; end = printed.indexOf("\n")) {
        const line = printed.slice(0, end);
        printed = printed.slice(end + 1);
        if (line.trim() === "") continue;
        lines += 1;
        lastTrouble = undefined;
        await feed.onLine(line).catch((error: unknown) => trouble(reasonOf(error)));
      }
    }
    cancel = undefined;
    return { lines, ended: { code: code ?? 1, said: said.trim() } };
  }

  async function once(): Promise<number> {
    let command: Command;
    try {
      command = await feed.command();
    } catch (error) {
      await trouble(reasonOf(error));
      return 0;
    }
    const { lines, ended } = await runChild(command);
    if (!isStopped && !isRestarting && ended.code !== 0) await trouble(ended);
    return lines;
  }

  async function loop(): Promise<void> {
    while (!isStopped) {
      isRestarting = false;
      const lines = await once();
      if (isStopped) break;
      if (!isRestarting && lines === 0) await $.clock.sleep(RESPAWN_MS);
    }
  }

  void loop();

  return {
    stop: () => {
      isStopped = true;
      cancel?.();
    },
    restart: () => {
      isRestarting = true;
      cancel?.();
    },
  };
}
