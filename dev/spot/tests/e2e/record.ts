// Records Claude Code's real replies to a case of case.ts, which the double of the mod replays:
// runs `claude -p` in the demo project, one session, on each message as Claude Code's own
// session gets a prompt that spot's mod submits, framed as Claude Code frames a plugin's prompt,
// by the turn that the unit tests' record of Claude Code shows, with spot's note beside it, as the
// mod adds it. Keeps what each turn ended with, the report of the subagent that it handed the
// message to where it did, and each file that the turn changed, with the version of Claude Code
// and the model that gave them. The demo project must be fresh, as the case's script makes it, and
// the run changes it, as Claude Code makes the fix.
//
//   bun dev/spot/tests/e2e/record.ts <case's slug> <demo project> <record.json>
import { readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { HANDOFF } from "../../../../plugins/spot/hooks/handoff";
import engine from "../unit/hooks/recorded/claude-code-2.1.334.json" with { type: "json" };
import { CASES, ID, promptOf } from "./case";
import type { Recording, Reply } from "./recorded";

const [slug, given, out] = Bun.argv.slice(2);
const played = CASES.find((each) => each.slug === slug);
if (played === undefined || given === undefined || out === undefined) {
  const slugs = CASES.map((each) => each.slug).join(" or ");
  console.error(`Usage: bun dev/spot/tests/e2e/record.ts <${slugs}> <demo project> <record.json>`);
  process.exit(2);
}
const project = given;
// The top of the repository, from which the record names the case's script.
const REPOSITORY = join(import.meta.dirname, "..", "..", "..", "..");
const { messages } = played;

// How Claude Code frames a prompt that a plugin submits, as the turn that it starts shows it: the
// text before and after the prompt in the recorded turn of a comment of spot's.
const submitted = engine.events["prompt.submit, a comment of spot's"].text;
const [before, after] = engine.events["turn.start, a comment of spot's"].text.split(submitted);

/** One line of the stream that `claude -p --output-format stream-json` writes, as far as read. */
type Line = {
  type: string;
  subtype?: string;
  model?: string;
  result?: string;
  parent_tool_use_id?: string | null;
  message?: { content: { type: string; text?: string }[] };
};

/** What one run of `claude -p` told: its model, the text its turn ended with, and a report. */
type Told = { model: string; said: string; report?: string };

function told(stream: string): Told {
  const lines = stream
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => JSON.parse(line) as Line);
  const model = lines.find((line) => line.type === "system" && line.subtype === "init")?.model;
  // The first result ends the prompt's own turn, as the mod hears it end.
  const said = lines.find((line) => line.type === "result")?.result;
  // A subagent's messages name the call that started it; its last text is its report.
  const report = lines
    .filter((line) => line.type === "assistant" && Boolean(line.parent_tool_use_id))
    .map((line) => line.message?.content.findLast((part) => part.type === "text")?.text)
    .findLast((text) => text !== undefined);
  if (model === undefined || said === undefined) throw new Error("claude -p told no turn's end");
  return { model, said: said.trim(), report: report?.trim() };
}

// The files of the demo project that git tracks, by path, with their text.
function files(): Map<string, string> {
  const listed = Bun.spawnSync(["git", "ls-files"], { cwd: project }).stdout.toString();
  const paths = listed.split("\n").filter((path) => path !== "");
  return new Map(paths.map((path) => [path, readFileSync(join(project, path), "utf-8")]));
}

const version = Bun.spawnSync(["claude", "--version"]).stdout.toString().split(" ")[0] ?? "";
const session = crypto.randomUUID();
const replies: Reply[] = [];
let model = "";
for (const [index, message] of messages.entries()) {
  const id = crypto.randomUUID();
  // The server hands a reply to the mod with each message before it in its thread and the answer
  // that the page shows for it, as server/threads.ts does.
  const earlier = replies.map((reply, before) => ({
    comment: messages[before]?.params.comment,
    answer: reply.answer,
  }));
  const params = message.command === "reply" ? { ...message.params, earlier } : message.params;
  const prompt = promptOf({ command: message.command, params }, id);
  const text = `${before}${prompt}${after}\n\n<system-reminder>\n${HANDOFF}\n</system-reminder>`;
  const kept = files();
  const ran = Bun.spawnSync(
    [
      "claude",
      "-p",
      "--output-format",
      "stream-json",
      "--verbose",
      ...(index === 0 ? ["--session-id", session] : ["--resume", session]),
      "--permission-mode",
      "bypassPermissions",
      "--",
      text,
    ],
    { cwd: project },
  );
  if (ran.exitCode !== 0) throw new Error(`claude -p failed: ${ran.stderr.toString()}`);
  const turn = told(ran.stdout.toString());
  model = turn.model;
  const changed = [...files()].filter(([path, now]) => kept.get(path) !== now);
  replies.push({
    name: message.name,
    prompt: prompt.replace(id, ID),
    ...(turn.report === undefined
      ? { answer: turn.said }
      : { handoff: turn.said, answer: turn.report }),
    files: Object.fromEntries(changed),
  });
  console.log(`${message.name}: ${JSON.stringify(replies.at(-1)).slice(0, 300)}`);
}
const recording: Recording = {
  claudeCode: version,
  model,
  how: `Recorded by dev/spot/tests/e2e/record.ts from claude -p ${version} in one session, on tidy as ${relative(REPOSITORY, played.project)} makes it, with --permission-mode bypassPermissions: each message of the case ${played.slug} of case.ts as spot's mod submits it, framed as Claude Code frames a plugin's prompt, with hooks/handoff.ts's note beside it in a system reminder; each turn's last text, the report of the subagent it handed the message to where it did, and each tracked file that the turn changed, with its text after the turn.`,
  replies,
};
writeFileSync(out, `${JSON.stringify(recording, null, 1)}\n`);
