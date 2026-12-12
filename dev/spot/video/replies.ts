// Gets the real work of spot's workers for the walkthrough video, and Haiku's real translation of
// the demo project's Japanese file: runs the script's comments and replies through spot in the demo
// project, as the E2E test's record.ts records a case, with each edit by Edit or Write asked on
// its card and allowed, and has the page send each block of the file's prose to Haiku, as the
// page sends it for an English page. Writes what each worker did and what Haiku gave each block
// to replies.json, with the demo project's folder named by a stand-in that the video's replay
// gives its own folder for.
//
//   bun dev/spot/video/replies.ts <demo project, as demo.sh makes it> <replies.json>
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { leavesIn, treeOf } from "../src/elements/leaves";
import { takeAlertsIn } from "../src/elements/rendered";
import { proseOf } from "../src/elements/translation";
import { recordRun, type Translation } from "../tests/e2e/record";
import { SCRIPT } from "./script";

const TRANSLATED = "docs/design.md";
const STAND_IN = "<demo project>";

const [project, out] = Bun.argv.slice(2);
if (project === undefined || out === undefined) {
  console.error("Usage: bun dev/spot/video/replies.ts <demo project> <replies.json>");
  process.exit(2);
}

// The page reads the file's prose so, as Markdown.tsx does before it asks for a translation.
function proseIn(text: string): Translation[] {
  const tree = treeOf(text);
  takeAlertsIn(tree);
  return leavesIn(tree).flatMap((leaf) => {
    const source = proseOf(leaf);
    return source === undefined ? [] : [{ text: source, language: "en", form: "markdown" }];
  });
}

// Claude Code names a file by its real path, as /private/tmp on macOS for /tmp.
function withStandIn(text: string, project: string): string {
  return text.replaceAll(realpathSync(project), STAND_IN).replaceAll(resolve(project), STAND_IN);
}

const translations = proseIn(readFileSync(join(project, TRANSLATED), "utf-8"));
const run = await recordRun(project, SCRIPT, { editsAsked: true, translations });
const how = `Recorded by dev/spot/video/replies.ts from claude -p ${run.claudeCode} in one session, on tidy as dev/spot/video/demo.sh makes it, given an origin of its own, so that the workers' pushes land, with --permission-mode default and Bash and mcp__spot__start allowed, so that each edit by Edit or Write asked for permission on its card, which the recording allowed at once, and a file written by Bash asked nothing, and --setting-sources project,local, which leaves out the settings, plugins, and CLAUDE.md of the user who recorded it. The comments and replies are those of dev/spot/video/script.ts, each work's steps as dev/spot/tests/e2e/record.ts records them, a post to /permissions being a card that the recording allowed. Each work's sent is the milliseconds from the first comment to its own, waited those from its own until it showed Doing, as it showed Waiting until a worker took it, such as once the work before it on the same file ended, and each step's after those from its Doing. ${STAND_IN} stands for the demo project's folder, which the replay names by its own. translated holds what Haiku gave each block of the prose of ${TRANSLATED} for a page in English, as the mod's command translate gave it.`;
writeFileSync(out, `${withStandIn(JSON.stringify({ ...run, how }, null, 1), project)}\n`);
