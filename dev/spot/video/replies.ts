// Gets Claude Code's real replies for the walkthrough video: runs `claude -p` in the demo project,
// one session, on the very prompts that spot sends for each comment and reply of the video, each
// with spot's note beside it, and the quick word of each comment that comes while Claude Code is
// busy, as spot asks a tool-less fork of the session for it. Writes what each gave to replies.json,
// which record.py replays through its stand-in for spot's mod, and the README as Claude Code left it.
//
//   bun dev/spot/video/replies.ts <demo project, as demo.sh makes it> <replies.json>
import { randomUUID } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { linesIn } from "../../../plugins/spot/server/thread";
import { HANDOFF } from "../../../plugins/spot/hooks/handoff";
import { interimAsk } from "../../../plugins/spot/hooks/interim";
import { promptOf, SCRIPT, type Step } from "./script";

const [project, out] = Bun.argv.slice(2);
if (project === undefined || out === undefined) {
  console.error("Usage: bun dev/spot/video/replies.ts <demo project> <replies.json>");
  process.exit(2);
}

// What a run of `claude -p` gave: the text that the main loop ended its turn with, and the report
// of the subagent that it handed the prompt to, where it did.
type Run = { said: string; report: string | undefined };

// The last text of a subagent's message in `message`, a line of the stream, or undefined for any
// other line.
function reportIn(message: {
  type?: string;
  parent_tool_use_id?: string | null;
  message?: { content: { type: string; text?: string }[] };
}): string | undefined {
  if (message.type !== "assistant" || !message.parent_tool_use_id) return undefined;
  return message.message?.content.findLast((part) => part.type === "text")?.text;
}

// What the stream `stdout` of a run of `claude -p` tells, as Run says.
function runOf(stdout: string): Run {
  let said: string | undefined;
  let report: string | undefined;
  for (const line of stdout.split("\n")) {
    if (line.trim() === "") continue;
    const message = JSON.parse(line);
    // The first result is the end of the prompt's own turn, as spot's mod takes it.
    if (message.type === "result" && said === undefined) said = String(message.result ?? "");
    report = reportIn(message) ?? report;
  }
  return { said: (said ?? "").trim(), report: report?.trim() };
}

// Runs `claude -p` in the demo project with `args`, and gives what it said, as its stream tells.
function claude(args: string[]): Run {
  const ran = Bun.spawnSync(
    ["claude", "-p", "--output-format", "stream-json", "--verbose", ...args],
    { cwd: project },
  );
  if (ran.exitCode !== 0) throw new Error(`claude -p failed: ${ran.stderr.toString()}`);
  return runOf(ran.stdout.toString());
}

const session = randomUUID();
let started = false;

// Sends `step`'s prompt into the session with spot's note beside it, as spot's mod does.
function send(step: Step): Run {
  const id = randomUUID();
  const prompt = promptOf(step, id);
  const note = `${prompt}\n\n<system-reminder>\n${HANDOFF}\n</system-reminder>`;
  const resume = started ? ["--resume", session] : ["--session-id", session];
  started = true;
  return claude([...resume, "--permission-mode", "bypassPermissions", "--", note]);
}

// The quick word of `step`, from a tool-less fork of the session, as spot's mod asks for it.
function quickWord(step: Step): string {
  const prompt = promptOf(step, randomUUID());
  return claude(["--resume", session, "--fork-session", "--tools", "", "--", interimAsk(prompt)])
    .said;
}

const replies: Record<string, unknown> = {};
for (const step of SCRIPT) {
  // A comment sent while the one before still runs gets Claude Code's quick word first.
  const interim = step.whileBusy === true ? quickWord(step) : undefined;
  const run = send(step);
  replies[step.name] = {
    prompt: promptOf(step, "<id>"),
    lines: linesIn(step.params),
    interim,
    // A question goes to a subagent, whose report answers it below the sentence it went with.
    ...(run.report === undefined
      ? { answer: run.said }
      : { handoff: run.said, answer: run.report }),
  };
  console.log(`${step.name}: ${JSON.stringify(replies[step.name]).slice(0, 200)}`);
}
replies.readme = readFileSync(join(project, "README.md"), "utf-8");
writeFileSync(out, `${JSON.stringify(replies, null, 2)}\n`);
