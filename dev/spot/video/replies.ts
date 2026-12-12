// Gets the real work of spot's workers for the walkthrough video: runs the script's comments and
// reply through spot in the demo project, as the E2E test's record.ts records a case, and writes
// what each worker did to replies.json, with the README as the workers left it.
//
//   bun dev/spot/video/replies.ts <demo project, as demo.sh makes it> <replies.json>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { recordRun } from "../tests/e2e/record";
import { SCRIPT } from "./script";

const [project, out] = Bun.argv.slice(2);
if (project === undefined || out === undefined) {
  console.error("Usage: bun dev/spot/video/replies.ts <demo project> <replies.json>");
  process.exit(2);
}

const run = await recordRun(project, SCRIPT);
const readme = readFileSync(join(project, "README.md"), "utf-8");
writeFileSync(out, `${JSON.stringify({ ...run, readme }, null, 2)}\n`);
