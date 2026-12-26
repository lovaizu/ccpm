// Istanbul counts, as Bun's own coverage counts lines and functions alone, and a branch that ends
// on the line it starts on counts as run whichever way it went.
import { plugin } from "bun";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const TOP = join(import.meta.dir, "..", "..", "..", "..");

export const COUNTED = [
  "plugins/spot/contract/**/*.ts",
  "plugins/spot/server/**/*.ts",
  "plugins/spot/hooks/**/*.ts",
  "plugins/spot/scripts/*.ts",
  "dev/spot/src/**/*.ts",
];

// A declaration file holds types alone, which run no line.
const COUNTED_PATH = new RegExp(
  `^${TOP}/(?:plugins/spot/(?:contract|server|hooks|scripts)/.+|dev/spot/src/.+)(?<!\\.d)\\.ts$`,
);

const COUNTERS = "__coverage__";

function counted(): unknown {
  const scope: object = globalThis;
  return COUNTERS in scope ? scope[COUNTERS] : {};
}

async function instrumented(path: string): Promise<string> {
  // Loaded only here, as a process whose modules are all shared already needs none of it.
  const { createInstrumenter } = await import("istanbul-lib-instrument");
  const instrumenter = createInstrumenter({
    esModules: true,
    coverageVariable: COUNTERS,
    // Each statement keeps its line, so that a failure's trace names the line in the source.
    generatorOpts: { retainLines: true },
    parserPlugins: ["typescript", "importAttributes", "explicitResourceManagement"],
  });
  return instrumenter.instrumentSync(readFileSync(path, "utf8"), path);
}

// The tests start hundreds of processes of the same few modules, and instrumenting them anew in
// each takes several times as long as the case itself, so the processes of a run share them.
async function sharedIn(folder: string, path: string): Promise<string> {
  // By its content, so that a folder kept for a second run gives no module as it was before.
  const key = new Bun.CryptoHasher("sha256").update(path).update(readFileSync(path)).digest("hex");
  const kept = join(folder, `${key}.ts`);
  if (existsSync(kept)) return readFileSync(kept, "utf8");
  const contents = await instrumented(path);
  // Renamed into place, so that a process beside this one never reads half a module.
  const written = join(folder, `${key}-${crypto.randomUUID()}`);
  writeFileSync(written, contents);
  renameSync(written, kept);
  return contents;
}

export function count(): () => void {
  const folder = process.env.SPOT_COVERAGE;
  if (folder === undefined || folder === "") return () => {};
  const shared = join(folder, "instrumented");
  mkdirSync(shared, { recursive: true });
  plugin({
    name: "spot coverage",
    setup(build) {
      build.onLoad({ filter: COUNTED_PATH }, async ({ path }) => ({
        contents: await sharedIn(shared, path),
        loader: "ts",
      }));
    },
  });
  return () => {
    const file = join(folder, `${process.pid}-${crypto.randomUUID()}.json`);
    writeFileSync(file, JSON.stringify(counted()));
  };
}
