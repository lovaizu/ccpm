// Whether spot's unit tests ran every line and branch of spot's code: the report of what each
// process of the tests counted, as instrument.ts says, in the folder named as `bun report.ts
// <folder>`, every module of instrument.ts's COUNTED in it, a module that no test loaded counted as
// one that no test runs. It prints the share of statements, branches, functions, and lines that
// ran across all of them, and each module short of 100% with its shares and the lines that didn't;
// writes all that it read, merged, to coverage-final.json in the folder; and exits with 1 where any
// share is below 100%.
import { Glob } from "bun";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createCoverageMap, type CoverageMapData } from "istanbul-lib-coverage";
import { createInstrumenter } from "istanbul-lib-instrument";
import { createContext } from "istanbul-lib-report";
import { create } from "istanbul-reports";
import { COUNTED, TOP } from "./instrument";

const folder = process.argv[2];
if (folder === undefined) {
  console.error("report.ts: name the folder that the tests wrote their counts to");
  process.exit(2);
}

const MERGED = "coverage-final.json";
const map = createCoverageMap({});
for (const name of readdirSync(folder)) {
  if (!name.endsWith(".json") || name === MERGED) continue;
  map.merge(JSON.parse(readFileSync(join(folder, name), "utf8")) as CoverageMapData);
}

// A module that no process loaded holds every statement and branch unrun.
const instrumenter = createInstrumenter({
  esModules: true,
  parserPlugins: ["typescript", "importAttributes", "explicitResourceManagement"],
});
for (const pattern of COUNTED) {
  for (const path of new Glob(pattern).scanSync({ cwd: TOP, absolute: true })) {
    if (path.endsWith(".d.ts") || map.files().includes(path)) continue;
    instrumenter.instrumentSync(readFileSync(path, "utf8"), path);
    map.addFileCoverage(instrumenter.lastFileCoverage());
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
