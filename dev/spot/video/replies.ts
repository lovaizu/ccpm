// Gets the real work of spot's workers for the walkthrough video, and Claude Sonnet's real
// translation of the demo project's Japanese file, with the demo project's folder named by a
// stand-in that the video's replay gives its own folder for.
//
// Given the names of some of the script's messages, or `translation` for the file's, it gets those
// alone, and keeps the rest of replies.json as it was, so that a scene added to the video takes its
// reply without the replies of the others, which the video already shows, changing.
//
//   bun dev/spot/video/replies.ts <demo project, as pull-request.sh makes it> <replies.json> [<name>...]
import { existsSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { passageEndedOf } from "../../../plugins/spot/contract/translation";
import { whyRefused } from "../../../plugins/spot/contract/commands";
import { MODEL_UNTIL_PICKED } from "../../../plugins/spot/contract/models";
import { proseBlocksOf } from "../src/elements/translation";
import { markdownProse } from "../src/features/sheet/fileProse";
import { askedOf, namesAskedOf } from "../src/translation/passages";
import { recordRun, type Translated, type TranslationAsked } from "../tests/e2e/record";
import { SCRIPT } from "./script";

const TRANSLATED = "docs/design.md";
const TRANSLATION = "translation";
const STAND_IN = "<demo project>";

const [project, out, ...names] = Bun.argv.slice(2);
if (project === undefined || out === undefined) {
  console.error("Usage: bun dev/spot/video/replies.ts <demo project> <replies.json> [<name>...]");
  process.exit(2);
}
const known = new Set([TRANSLATION, ...SCRIPT.map(({ name }) => name)]);
const unknown = names.filter((name) => !known.has(name));
const messages = names.length === 0 ? SCRIPT : SCRIPT.filter(({ name }) => names.includes(name));
const orphans = messages.filter(({ to }) => to !== undefined && !names.includes(to));
if (unknown.length > 0 || (names.length > 0 && orphans.length > 0)) {
  console.error(
    `replies.ts: name ${TRANSLATION} or messages of script.ts, each reply with the comment it answers: ${[...unknown, ...orphans.map(({ name }) => name)].join(", ")}`,
  );
  process.exit(2);
}
if (names.length > 0 && !existsSync(out)) {
  console.error(`replies.ts: ${out} doesn't exist yet, so run it with no names first`);
  process.exit(2);
}

// The page sends a file as short as this one whole, as one passage, and asks for its names beside it.
function translationOf(project: string, path: string): TranslationAsked[] {
  const file = markdownProse(path, proseBlocksOf(readFileSync(join(project, path), "utf-8")));
  return [
    {
      command: "passage",
      asked: askedOf(file, file.blocks, { language: "en", model: MODEL_UNTIL_PICKED }),
    },
    { command: "names", asked: namesAskedOf(file, "en") },
  ];
}

function whyNotTranslated({ command, result }: Translated): string | undefined {
  const refused = whyRefused(result);
  if (refused !== undefined || command === "names") return refused;
  return passageEndedOf(result).unreadable;
}

// Claude Code names a file by its real path, as /private/tmp on macOS for /tmp.
function withStandIn(text: string, project: string): string {
  return text.replaceAll(realpathSync(project), STAND_IN).replaceAll(resolve(project), STAND_IN);
}

const isTranslated = names.length === 0 || names.includes(TRANSLATION);
const translation = isTranslated ? translationOf(project, TRANSLATED) : [];
const run = JSON.parse(
  withStandIn(
    JSON.stringify(await recordRun(project, messages, { editsAsked: true, translation })),
    project,
  ),
);
const refusals = run.translated.flatMap((each: Translated) => whyNotTranslated(each) ?? []);
if (refusals.length > 0) {
  console.error(`replies.ts: ${TRANSLATED} came back untranslated, so run it again: ${refusals}`);
  process.exit(1);
}
const kept = names.length === 0 ? run : JSON.parse(readFileSync(out, "utf-8"));
// The video shows the works as those of one session, and the translation apart from them.
if (messages.length > 0 && (run.claudeCode !== kept.claudeCode || run.model !== kept.model)) {
  console.error(
    `replies.ts: these replies came from Claude Code ${run.claudeCode} on ${run.model}, and the others from ${kept.claudeCode} on ${kept.model}, so run it with no names to get them all again`,
  );
  process.exit(1);
}
const works = SCRIPT.flatMap(({ name }) => {
  const work = [...run.works, ...kept.works].find((each) => each.name === name);
  return work === undefined ? [] : [work];
});
const whole = `Recorded by dev/spot/video/replies.ts from claude -p ${run.claudeCode} in one session, on tidy as dev/spot/video/pull-request.sh makes it, so that the workers' pushes land on its origin, with --permission-mode default and Bash and mcp__spot__start allowed, so that each edit by Edit or Write asked for permission on its card, which the recording allowed at once, and a file written by Bash asked nothing, and --setting-sources project,local, which leaves out the settings, plugins, and CLAUDE.md of the user who recorded it. The comments and replies are those of dev/spot/video/script.ts, each work's steps as dev/spot/tests/e2e/record.ts records them, a post to /permissions being a card that the recording allowed. Each work's sent is the milliseconds from the first comment to its own, waited those from its own until it showed Doing, as it showed Waiting until a worker took it, such as once the work before it on the same file ended, and each step's after those from its Doing. ${STAND_IN} stands for the demo project's folder, which the replay names by its own.`;
const later = messages.map(({ name }) => name).join(", ");
const partly =
  later === ""
    ? kept.how
    : `${kept.how} The works of ${later} were recorded later the same way, from claude -p ${run.claudeCode} in a session of their own, on tidy as dev/spot/video/pull-request.sh makes it, each one's sent from that session's first comment.`;
const how = names.length === 0 ? whole : partly;
const translated = isTranslated
  ? {
      how: `Recorded by dev/spot/video/replies.ts from claude -p ${run.claudeCode}, on tidy as dev/spot/video/pull-request.sh makes it. Each of answers holds a command of the mod with what a page in English asks of it for ${TRANSLATED}, and what the mod gave back from Claude Sonnet: the parts in the order that they came in, then the result.`,
      answers: run.translated,
    }
  : kept.translated;
writeFileSync(out, `${JSON.stringify({ ...kept, works, translated, how }, null, 1)}\n`);
