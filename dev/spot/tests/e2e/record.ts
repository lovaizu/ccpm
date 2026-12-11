// Records Claude Code's real replies to a case of case.ts, which the double of the mod replays:
// runs `claude -p` in the demo project, one session, first on what /spot:up gives the session once
// the server runs, then on each message as Claude Code's own session gets a prompt that spot's mod
// submits, framed as Claude Code frames a plugin's prompt, by the turn that the unit tests' record
// of Claude Code shows. Beside it runs a mod of its own that takes the report of each subagent whose
// Agent call names the message, as hooks/register.ts takes that of a prompt of the page, so that
// Claude Code gives the session none, and the report then goes to the session in a turn of its own,
// framed as the mod submits it. Keeps what the prompt's turn ended with, the report and what its
// turn ended with where the turn handed the message to a subagent, and each file that they changed,
// with the version of Claude Code and the model that gave them. The demo project must be fresh, as the
// case's script makes it, and the run changes it, as Claude Code makes the fix.
//
//   bun dev/spot/tests/e2e/record.ts <case's slug> <demo project> <record.json>
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { reportText } from "../../../../plugins/spot/hooks/commands";
import { UP } from "../../video/up";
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

function framed(prompt: string): string {
  return `${before}${prompt}${after}`;
}

/** One line of the stream that `claude -p --output-format stream-json` writes, as far as read. */
type Line = { type: string; subtype?: string; model?: string; result?: string };

type Report = { id: string; status: string; text: string };

const scratch = mkdtempSync(join(tmpdir(), "spot-record-"));
const plugin = join(scratch, "plugin");
const kept = join(scratch, "kept");
mkdirSync(join(plugin, ".claude-plugin"), { recursive: true });
mkdirSync(join(plugin, "hooks"));
mkdirSync(kept);
writeFileSync(
  join(plugin, ".claude-plugin", "plugin.json"),
  JSON.stringify({ name: "spot-record", version: "0.0.0" }),
);
writeFileSync(join(plugin, "hooks", "hooks.json"), JSON.stringify({ modules: ["./keep.ts"] }));
writeFileSync(
  join(plugin, "hooks", "keep.ts"),
  `const named = new Map();
export const register = (on) => {
  on("agent.spawn", async ($, e, next) => {
    const id = /^\\(([0-9a-f-]{36})\\)/.exec(e.description)?.[1];
    if (e.parentAgentId !== undefined || id === undefined) return next(e);
    const spawned = await next({ ...e, background: true });
    if (spawned.agentId !== undefined) named.set(spawned.agentId, id);
    return spawned;
  });
  on("agent.report", async ($, e, next) => {
    const id = named.get(e.agentId);
    if (id === undefined) return next(e);
    const report = JSON.stringify({ id, status: e.status, text: e.text });
    await $.fs.write(${JSON.stringify(kept)} + "/" + e.agentId + ".json", report);
    return { consumed: "record.ts gives the report to the session in a turn of its own" };
  });
};
`,
);

const session = crypto.randomUUID();
let isStarted = false;

function turn(text: string): { model: string; said: string } {
  const ran = Bun.spawnSync(
    [
      "claude",
      "-p",
      "--output-format",
      "stream-json",
      "--verbose",
      ...(isStarted ? ["--resume", session] : ["--session-id", session]),
      // The recording user's own settings, plugins, and CLAUDE.md would steer the session by
      // instructions that no other user of spot shares, such as where to commit a fix.
      "--setting-sources",
      "project,local",
      "--plugin-dir",
      plugin,
      "--permission-mode",
      "bypassPermissions",
      "--",
      text,
    ],
    { cwd: project },
  );
  if (ran.exitCode !== 0) throw new Error(`claude -p failed: ${ran.stderr.toString()}`);
  isStarted = true;
  const lines = ran.stdout
    .toString()
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => JSON.parse(line) as Line);
  const model = lines.find((line) => line.type === "system" && line.subtype === "init")?.model;
  const said = lines.find((line) => line.type === "result")?.result;
  if (model === undefined || said === undefined) throw new Error("claude -p told no turn's end");
  return { model, said: said.trim() };
}

function takeReport(id: string): string | undefined {
  const names = readdirSync(kept);
  const reports = names.map(
    (name) => JSON.parse(readFileSync(join(kept, name), "utf-8")) as Report,
  );
  for (const name of names) rmSync(join(kept, name));
  if (reports.length === 0) return undefined;
  const [report] = reports;
  if (reports.length > 1 || report?.status !== "completed" || report.id !== id) {
    throw new Error(
      `the turn handed the message to subagents that gave ${JSON.stringify(reports)}`,
    );
  }
  return report.text.trim();
}

function files(): Map<string, string> {
  const listed = Bun.spawnSync(["git", "ls-files"], { cwd: project }).stdout.toString();
  const paths = listed.split("\n").filter((path) => path !== "");
  return new Map(paths.map((path) => [path, readFileSync(join(project, path), "utf-8")]));
}

function replied(
  prompt: string,
  id: string,
): Pick<Reply, "handoff" | "report" | "answer"> & { model: string } {
  const handed = turn(framed(prompt));
  const report = takeReport(id);
  if (report === undefined) return { model: handed.model, answer: handed.said };
  const answered = turn(framed(reportText(id, prompt, report)));
  if (takeReport(id) !== undefined) {
    throw new Error("the report's turn handed the message on again");
  }
  return { model: answered.model, handoff: handed.said, report, answer: answered.said };
}

const version = Bun.spawnSync(["claude", "--version"]).stdout.toString().split(" ")[0] ?? "";
const replies: Reply[] = [];
let model = "";
try {
  turn(UP);
  for (const message of messages) {
    const id = crypto.randomUUID();
    // The server hands a reply to the mod with each message before it in its thread and the answer
    // that the page shows for it, as server/threads.ts does.
    const earlier = replies.map((reply, before) => ({
      comment: messages[before]?.params.comment,
      answer: reply.answer,
    }));
    const params = message.command === "reply" ? { ...message.params, earlier } : message.params;
    const prompt = promptOf({ command: message.command, params }, id);
    const unchanged = files();
    const { model: replier, ...reply } = replied(prompt, id);
    model = replier;
    const changed = [...files()].filter(([path, now]) => unchanged.get(path) !== now);
    replies.push({
      name: message.name,
      prompt: prompt.replace(id, ID),
      ...reply,
      files: Object.fromEntries(changed),
    });
    console.log(`${message.name}: ${JSON.stringify(replies.at(-1)).slice(0, 300)}`);
  }
} finally {
  rmSync(scratch, { recursive: true });
}
const recording: Recording = {
  claudeCode: version,
  model,
  how: `Recorded by dev/spot/tests/e2e/record.ts from claude -p ${version} in one session, on tidy as ${relative(REPOSITORY, played.project)} makes it, with --permission-mode bypassPermissions, --setting-sources project,local, which leaves out the settings, plugins, and CLAUDE.md of the user who recorded it, and a mod of record.ts's own, loaded by --plugin-dir, that ran in the background each subagent whose Agent call named the message by its id and took its report, as hooks/register.ts does: first the last paragraph of skills/up/SKILL.md, which has the session read domain/comments.md, as /spot:up gives it once the server runs; then each message of the case ${played.slug} of case.ts as spot's mod submits it, framed as Claude Code frames a plugin's prompt; where the turn handed the message to a subagent, the subagent's report in a turn of its own, in hooks/commands.ts's reportText, framed as the message was; the last text of each turn and the report, and each tracked file that the turns and the subagent changed, with its text after them.`,
  replies,
};
writeFileSync(out, `${JSON.stringify(recording, null, 1)}\n`);
