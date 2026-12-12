// Gets the real work of spot's workers for the walkthrough video, and Haiku's real translation of
// the demo project's Japanese file: runs the script's comments and replies through spot in the demo
// project, as the E2E test's record.ts records a case, with each edit by Edit or Write asked on
// its card and allowed, and has the page send each block of the file's prose to Haiku, as the
// page sends it for an English page. Writes what each worker did and what Haiku gave each block
// to replies.json, with the demo project's folder named by a stand-in that the video's replay
// gives its own folder for.
//
// Given the names of some of the script's messages, it runs those alone, and keeps the rest of
// replies.json as it was, so that a scene added to the video takes its reply without the replies
// of the others, which the video already shows, changing.
//
//   bun dev/spot/video/replies.ts <demo project, as pull-request.sh makes it> <replies.json> [<name>...]
import { existsSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { leavesIn, treeOf } from "../src/elements/leaves";
import { takeAlertsIn } from "../src/elements/rendered";
import { proseOf } from "../src/elements/translation";
import { recordRun, type Translation } from "../tests/e2e/record";
import { SCRIPT } from "./script";

const TRANSLATED = "docs/design.md";
const STAND_IN = "<demo project>";

const [project, out, ...names] = Bun.argv.slice(2);
if (project === undefined || out === undefined) {
  console.error("Usage: bun dev/spot/video/replies.ts <demo project> <replies.json> [<name>...]");
  process.exit(2);
}
const unknown = names.filter((name) => !SCRIPT.some((message) => message.name === name));
const messages = names.length === 0 ? SCRIPT : SCRIPT.filter(({ name }) => names.includes(name));
const orphans = messages.filter(({ to }) => to !== undefined && !names.includes(to));
if (unknown.length > 0 || (names.length > 0 && orphans.length > 0)) {
  console.error(
    `replies.ts: name messages of script.ts, each reply with the comment it answers: ${[...unknown, ...orphans.map(({ name }) => name)].join(", ")}`,
  );
  process.exit(2);
}
if (names.length > 0 && !existsSync(out)) {
  console.error(`replies.ts: ${out} doesn't exist yet, so run it with no names first`);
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

const translations =
  names.length === 0 ? proseIn(readFileSync(join(project, TRANSLATED), "utf-8")) : undefined;
const run = JSON.parse(
  withStandIn(
    JSON.stringify(await recordRun(project, messages, { editsAsked: true, translations })),
    project,
  ),
);
const kept = names.length === 0 ? run : JSON.parse(readFileSync(out, "utf-8"));
if (run.claudeCode !== kept.claudeCode || run.model !== kept.model) {
  console.error(
    `replies.ts: these replies came from Claude Code ${run.claudeCode} on ${run.model}, and the others from ${kept.claudeCode} on ${kept.model}, so run it with no names to get them all again`,
  );
  process.exit(1);
}
const works = SCRIPT.flatMap(({ name }) => {
  const work = [...run.works, ...kept.works].find((each) => each.name === name);
  return work === undefined ? [] : [work];
});
const whole = `Recorded by dev/spot/video/replies.ts from claude -p ${run.claudeCode} in one session, on tidy as dev/spot/video/pull-request.sh makes it, so that the workers' pushes land on its origin, with --permission-mode default and Bash and mcp__spot__start allowed, so that each edit by Edit or Write asked for permission on its card, which the recording allowed at once, and a file written by Bash asked nothing, and --setting-sources project,local, which leaves out the settings, plugins, and CLAUDE.md of the user who recorded it. The comments and replies are those of dev/spot/video/script.ts, each work's steps as dev/spot/tests/e2e/record.ts records them, a post to /permissions being a card that the recording allowed. Each work's sent is the milliseconds from the first comment to its own, waited those from its own until it showed Doing, as it showed Waiting until a worker took it, such as once the work before it on the same file ended, and each step's after those from its Doing. ${STAND_IN} stands for the demo project's folder, which the replay names by its own. translated holds what Haiku gave each block of the prose of ${TRANSLATED} for a page in English, as the mod's command translate gave it.`;
const how =
  names.length === 0
    ? whole
    : `${kept.how} The works of ${names.join(", ")} were recorded later the same way, from claude -p ${run.claudeCode} in a session of their own, on tidy as dev/spot/video/pull-request.sh makes it, each one's sent from that session's first comment.`;
writeFileSync(out, `${JSON.stringify({ ...kept, works, how }, null, 1)}\n`);
