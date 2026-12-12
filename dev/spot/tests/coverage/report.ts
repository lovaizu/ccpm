// Whether spot's unit tests ran every line and branch of spot's code.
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
