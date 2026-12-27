// Whether spot's unit tests ran every line and branch of spot's code.
import { Glob } from "bun";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createCoverageMap } from "istanbul-lib-coverage";
import { createInstrumenter } from "istanbul-lib-instrument";
import { createContext } from "istanbul-lib-report";
import { create } from "istanbul-reports";
import * as v from "valibot";
import { parsed } from "../../../../plugins/spot/contract/message";
import { COUNTED, TOP } from "./instrument";

const folder = process.argv[2];
if (folder === undefined) {
  console.error("report.ts: name the folder that the tests wrote their counts to");
  process.exit(2);
}

const MERGED = "coverage-final.json";

// A process gives its counts alone, and the instrumenter gives the map of each module from its
// source, as istanbul-lib-coverage's types of a map don't hold the empty location of a branch that
// its instrumenter makes.
const Counts = v.record(v.string(), v.number());
const Counted = v.record(
  v.string(),
  v.object({ s: Counts, f: Counts, b: v.record(v.string(), v.array(v.number())) }),
);

const instrumenter = createInstrumenter({
  esModules: true,
  parserPlugins: ["typescript", "importAttributes", "explicitResourceManagement"],
});
const map = createCoverageMap({});
// A module that no process loaded holds every statement and branch unrun.
const unrun = new Map(
  COUNTED.flatMap((pattern) => [...new Glob(pattern).scanSync({ cwd: TOP, absolute: true })])
    .filter((path) => !path.endsWith(".d.ts"))
    .map((path) => {
      instrumenter.instrumentSync(readFileSync(path, "utf8"), path);
      return [path, instrumenter.lastFileCoverage()] as const;
    }),
);
for (const coverage of unrun.values()) map.addFileCoverage(structuredClone(coverage));
for (const name of readdirSync(folder)) {
  if (!name.endsWith(".json") || name === MERGED) continue;
  const path = join(folder, name);
  const counted = parsed(
    Counted,
    JSON.parse(readFileSync(path, "utf8")),
    `${path} must hold a process's counts as instrument.ts writes them`,
  );
  for (const [source, counts] of Object.entries(counted)) {
    const coverage = unrun.get(source);
    if (coverage === undefined) {
      throw new Error(`report.ts: ${path} counts ${source}, which no pattern of COUNTED names`);
    }
    map.merge({ [source]: { ...structuredClone(coverage), ...counts } });
  }
}

writeFileSync(join(folder, MERGED), JSON.stringify(map.toJSON()));
const context = createContext({ coverageMap: map, dir: folder, defaultSummarizer: "nested" });
create("text", { skipFull: true }).execute(context);
create("text-summary").execute(context);

const summary = map.getCoverageSummary();
const short = (["statements", "branches", "functions", "lines"] as const).filter(
  (metric) => summary[metric].pct < 100,
);
if (short.length > 0) {
  console.error(
    `report.ts: the unit tests leave ${short.join(", ")} of spot's code unrun, as listed above; ` +
      `each needs the test of the case that calls for it, or no case does and it goes`,
  );
  process.exit(1);
}
