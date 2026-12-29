import { setDefaultTimeout } from "bun:test";
import { join } from "node:path";

const TIMEOUT_ON_A_BUSY_MACHINE_MS = 60_000;
setDefaultTimeout(TIMEOUT_ON_A_BUSY_MACHINE_MS);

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
