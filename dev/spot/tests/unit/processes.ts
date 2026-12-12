import { setDefaultTimeout } from "bun:test";
import { join } from "node:path";

// A process of spot's code starts in a tenth of a second on a quiet machine, counted or not. On a
// machine busy with other work, such as other checks run beside the tests, a start took more than
// the 5 seconds that bun test gives a case by default, and its case failed with no fault in spot's
// code. A case that runs such processes may take a minute, which a process that hangs still runs
// past.
setDefaultTimeout(60_000);

export const PLUGIN = join(import.meta.dir, "..", "..", "..", "..", "plugins", "spot");

const COUNT = join(import.meta.dir, "..", "coverage", "process.ts");

type Env = Record<string, string | undefined>;

export function envOf(more: Env = {}): Env {
  const env: Env = { ...process.env, ...more };
  if (process.env.SPOT_COVERAGE) {
    env.BUN_OPTIONS = [more.BUN_OPTIONS, `--preload ${COUNT}`].filter(Boolean).join(" ");
  }
  return env;
}
