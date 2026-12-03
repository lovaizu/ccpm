// How a test runs spot's code as a process of its own, as the mod runs a script or the server:
// with Bun, and with the count of what it runs where the tests count it, as
// dev/spot/tests/coverage/process.ts says.
import { setDefaultTimeout } from "bun:test";
import { join } from "node:path";

// A process of spot's code starts in a tenth of a second on a quiet machine, counted or not. On a
// machine busy with other work, such as other checks run beside the tests, a start took more than
// the 5 seconds that bun test gives a case by default, and its case failed with no fault in spot's
// code. A case that runs such processes may take a minute, which a process that hangs still runs
// past.
setDefaultTimeout(60_000);

/** The folder of spot's plugin, from which the tests run its server and scripts. */
export const PLUGIN = join(import.meta.dir, "..", "..", "..", "..", "plugins", "spot");

const COUNT = join(import.meta.dir, "..", "coverage", "process.ts");

/**
 * Gives the environment of a process of spot's code: this one's, with `more`, and with what has
 * the process count the lines and branches it runs where SPOT_COVERAGE names a folder.
 */
export function envOf(more: Record<string, string> = {}): Record<string, string> {
  const env: Record<string, string> = { ...(process.env as Record<string, string>), ...more };
  if (process.env.SPOT_COVERAGE) env.BUN_OPTIONS = `--preload ${COUNT}`;
  return env;
}
