// Which of spot's code the unit tests count lines and branches of, and how: each module of the
// server, the mod, the scripts, and the page's .ts modules, counted by Istanbul as Bun loads it,
// where SPOT_COVERAGE names the folder that each process writes what it counted to. Bun's own
// coverage counts lines and functions alone, and a branch that ends on the line it starts on
// counts as run whichever way it went.
import { plugin } from "bun";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createInstrumenter } from "istanbul-lib-instrument";

/** The top of the repository, from which each counted module is named. */
export const TOP = join(import.meta.dir, "..", "..", "..", "..");

/** The globs, from the repository's top, of the modules that the tests count. */
export const COUNTED = [
  "plugins/spot/server/*.ts",
  "plugins/spot/hooks/*.ts",
  "plugins/spot/scripts/*.ts",
  "dev/spot/src/**/*.ts",
];

// A declaration file holds types alone, which run no line.
const COUNTED_PATH = new RegExp(
  `^${TOP}/(?:plugins/spot/(?:server|hooks|scripts)/[^/]+|dev/spot/src/.+)(?<!\\.d)\\.ts$`,
);

// The variable that Istanbul's counters live in, on the global object.
const COUNTERS = "__coverage__";

/** Gives the counts of this process so far, by each module's absolute path. */
function counted(): Record<string, unknown> {
  return ((globalThis as Record<string, unknown>)[COUNTERS] ?? {}) as Record<string, unknown>;
}

/**
 * Counts each module of COUNTED that this process loads from now on, where SPOT_COVERAGE names a
 * folder, and gives the function that writes what it counted there, as a file of its own; or gives
 * a function that does nothing, where SPOT_COVERAGE is unset.
 */
export function count(): () => void {
  const folder = process.env.SPOT_COVERAGE;
  if (folder === undefined || folder === "") return () => {};
  const instrumenter = createInstrumenter({
    esModules: true,
    coverageVariable: COUNTERS,
    // Each statement keeps its line, so that a failure's trace names the line in the source.
    generatorOpts: { retainLines: true },
    parserPlugins: ["typescript", "importAttributes", "explicitResourceManagement"],
  });
  plugin({
    name: "spot coverage",
    setup(build) {
      build.onLoad({ filter: COUNTED_PATH }, async ({ path }) => ({
        contents: instrumenter.instrumentSync(await Bun.file(path).text(), path),
        loader: "ts",
      }));
    },
  });
  return () => {
    mkdirSync(folder, { recursive: true });
    const file = join(folder, `${process.pid}-${crypto.randomUUID()}.json`);
    writeFileSync(file, JSON.stringify(counted()));
  };
}
