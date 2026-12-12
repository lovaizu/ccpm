// Istanbul counts, as Bun's own coverage counts lines and functions alone, and a branch that ends
// on the line it starts on counts as run whichever way it went.
import { plugin } from "bun";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createInstrumenter } from "istanbul-lib-instrument";

export const TOP = join(import.meta.dir, "..", "..", "..", "..");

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

const COUNTERS = "__coverage__";

function counted(): Record<string, unknown> {
  return ((globalThis as Record<string, unknown>)[COUNTERS] ?? {}) as Record<string, unknown>;
}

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
