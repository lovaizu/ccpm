import { plugin } from "bun";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const TOP = join(import.meta.dir, "..", "..", "..", "..");

export const COUNTED = [
  "plugins/spot/contract/**/*.ts",
  "plugins/spot/server/**/*.ts",
  "plugins/spot/hooks/**/*.ts",
  "dev/spot/src/**/*.ts",
];

const COUNTED_PATH = new RegExp(
  `^${TOP}/(?:plugins/spot/(?:contract|server|hooks)/.+|dev/spot/src/.+)(?<!\\.d)\\.ts$`,
);

const COUNTERS = "__coverage__";

function counted(): unknown {
  const scope: object = globalThis;
  return COUNTERS in scope ? scope[COUNTERS] : {};
}

async function instrumented(path: string): Promise<string> {
  const { createInstrumenter } = await import("istanbul-lib-instrument");
  const instrumenter = createInstrumenter({
    esModules: true,
    coverageVariable: COUNTERS,
    generatorOpts: { retainLines: true },
    parserPlugins: ["typescript", "importAttributes", "explicitResourceManagement"],
  });
  return instrumenter.instrumentSync(readFileSync(path, "utf8"), path);
}

async function sharedIn(folder: string, path: string): Promise<string> {
  const key = new Bun.CryptoHasher("sha256").update(path).update(readFileSync(path)).digest("hex");
  const kept = join(folder, `${key}.ts`);
  if (existsSync(kept)) return readFileSync(kept, "utf8");
  const contents = await instrumented(path);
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
