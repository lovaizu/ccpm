// Records real runs of spot's workers on the messages of a case of case.ts, which the double of the
// mod replays. It runs `claude -p` in the demo project with spot's plugin, whose mod starts
// spot:worker for each comment of the page and sends each reply to the worker of its thread, and
// with a mod of its own that keeps each row of the session's conversations. The session's main
// loop starts spot's server and waits, while record.ts sends each message as the page sends it and
// follows the threads as the page does. For each comment and reply it keeps the worker that took it,
// what the mod gave the worker, each post that the threads show at its time from the work's start,
// each file that the work changed, and the handover note that the mod added to the session. The demo
// project must be fresh, as the case's script makes it, and the run changes it, as the workers make
// their fixes and push them.
//
//   bun dev/spot/tests/e2e/record.ts <case's slug> <demo project> <record.json>
import { appendFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { routeOf } from "../../../../plugins/spot/hooks/commands";
import { CASES, PLUGIN, type Message } from "./case";
import type { Recording, Step, Work } from "./recorded";

// A worker takes minutes on a fix, and the main loop's wait runs in turns of Bash's longest timeout.
const WAIT_MS = 30 * 60_000;
const POLL_MS = 500;
// The mod adds the last handover note just after the last work shows done.
const NOTE_MS = 5_000;

type Said = { text: string } | { questions: { question: string }[] };
type Exchange = {
  id: string;
  state: string;
  messages?: (Said & { id: string })[];
  failed?: string;
  stopped?: true;
};
type Thread = { id: string; exchanges: Exchange[] };
/** A thread as the server told it, with the time and the files of the repository then. */
type Seen = { at: number; thread: Thread; files: Map<string, string> };

type Block = { type: string; text?: string; name?: string; input?: Record<string, unknown> };
/** A row of one of the session's conversations, as the mod of record.ts keeps it. */
type Row = {
  agentId?: string;
  door: string;
  origin: { kind: string; model?: string };
  message: { content: string | Block[] };
};

/** What a run recorded: the Claude Code, the workers' model, and each work in the order sent. */
export type Run = { claudeCode: string; model: string; works: Work[] };

function git(project: string, ...args: string[]): string {
  const ran = Bun.spawnSync(["git", ...args], { cwd: project });
  if (ran.exitCode !== 0) throw new Error(`git ${args.join(" ")} failed: ${ran.stderr.toString()}`);
  return ran.stdout.toString().trim();
}

// A worker pushes each fix, as the user's repository has a remote.
function giveOrigin(project: string, scratch: string): void {
  if (git(project, "remote") !== "") return;
  const origin = join(scratch, "origin.git");
  git(project, "clone", "-q", "--bare", project, origin);
  git(project, "remote", "add", "origin", origin);
  git(project, "push", "-q", "-u", "origin", git(project, "branch", "--show-current"));
}

function filesOf(project: string): Map<string, string> {
  const listed = git(project, "ls-files", "--cached", "--others", "--exclude-standard");
  const paths = listed.split("\n").filter((path) => path !== "");
  return new Map(paths.map((path) => [path, readFileSync(join(project, path), "utf-8")]));
}

function putKeeper(plugin: string, rows: string): void {
  mkdirSync(join(plugin, ".claude-plugin"), { recursive: true });
  mkdirSync(join(plugin, "hooks"));
  writeFileSync(
    join(plugin, ".claude-plugin", "plugin.json"),
    JSON.stringify({ name: "spot-record", version: "0.0.0" }),
  );
  writeFileSync(join(plugin, "hooks", "hooks.json"), JSON.stringify({ modules: ["./keep.ts"] }));
  // One file for each row, named so that the names sort in the order the rows came.
  writeFileSync(
    join(plugin, "hooks", "keep.ts"),
    `let count = 0;
export const register = (on) => {
  on("session.append", async ($, e, next) => {
    const name = String(Date.now()) + "-" + String(count++).padStart(6, "0") + ".json";
    const { agentId, door, origin, message } = e;
    await $.fs.write(${JSON.stringify(rows)} + "/" + name, JSON.stringify({ agentId, door, origin, message }));
    return next(e);
  });
};
`,
  );
}

async function* linesOf(stream: ReadableStream<Uint8Array>, end: string): AsyncGenerator<string> {
  const decoder = new TextDecoder();
  let held = "";
  for await (const chunk of stream) {
    held += decoder.decode(chunk, { stream: true });
    let at = held.indexOf(end);
    while (at >= 0) {
      yield held.slice(0, at);
      held = held.slice(at + end.length);
      at = held.indexOf(end);
    }
  }
}

/** The session, with its main loop holding a turn while the workers run, until `done` exists. */
function startSession(project: string, keeper: string, done: string, log: string) {
  const ask = [
    "Call the tool mcp__spot__start.",
    "Then run this command with Bash, with a timeout of 600000 milliseconds, and run it again each time it exits with 1, until it exits with 0:",
    `\`for i in $(seq 590); do [ -e '${done}' ] && exit 0; sleep 1; done; exit 1\`.`,
    "Then end your turn with the word ended.",
  ].join(" ");
  const env: Record<string, string | undefined> = { ...process.env, SPOT_ADDRESS: "127.0.0.1" };
  // Outside a sandbox's judgment, the server listens where record.ts reaches it.
  delete env.SANDBOX_NAME;
  const session = Bun.spawn(
    [
      "claude",
      "-p",
      "--output-format",
      "stream-json",
      "--verbose",
      // The recording user's own settings, plugins, and CLAUDE.md would steer the workers by
      // instructions that no other user of spot shares.
      "--setting-sources",
      "project,local",
      "--plugin-dir",
      PLUGIN,
      "--plugin-dir",
      keeper,
      "--permission-mode",
      "bypassPermissions",
      "--",
      ask,
    ],
    { cwd: project, env, stdout: "pipe", stderr: "pipe" },
  );
  // The stream is read to its end, as a session whose output no one reads stops.
  const page = new Promise<URL>((resolve, reject) => {
    void (async () => {
      for await (const line of linesOf(session.stdout, "\n")) {
        appendFileSync(log, `${line}\n`);
        const found = /http:\/\/[\d.:]+\/#token=[\w-]+/.exec(line)?.[0];
        if (found !== undefined) resolve(new URL(found));
      }
      reject(new Error(`the session gave no page: ${await new Response(session.stderr).text()}`));
    })();
  });
  return { session, page };
}

/** The page's side: it sends commands and follows the threads, as spot's page does. */
function pageOf(url: URL, project: string, seen: Seen[], isEnding: () => boolean) {
  const origin = `http://${url.host}`;
  const token = url.hash.slice("#token=".length);
  void (async () => {
    const answer = await fetch(`${origin}/api/events`, { headers: { "X-Spot-Token": token } });
    try {
      for await (const block of linesOf(answer.body as ReadableStream<Uint8Array>, "\n\n")) {
        const event = /^event: (.*)$/m.exec(block)?.[1];
        const data = /^data: (.*)$/m.exec(block)?.[1];
        if (event !== "thread" || data === undefined) continue;
        seen.push({ at: Date.now(), thread: JSON.parse(data) as Thread, files: filesOf(project) });
      }
    } catch (error) {
      // The server ends with the session, and its end ends the events.
      if (!isEnding()) console.error(`record.ts: the page's events ended: ${String(error)}`);
    }
  })();
  return async (command: string, params: Record<string, unknown>): Promise<string> => {
    const sent = await fetch(`${origin}/api/commands`, {
      method: "POST",
      headers: { "X-Spot-Token": token, Origin: origin, "Content-Type": "application/json" },
      body: JSON.stringify({ command, params }),
    });
    if (sent.status !== 202) throw new Error(`the server refused ${command}: ${await sent.text()}`);
    return ((await sent.json()) as { id: string }).id;
  };
}

function exchangeIn(
  seen: Seen[],
  id: string,
): { at: number; exchange: Exchange; files: Map<string, string> }[] {
  return seen.flatMap(({ at, thread, files }) => {
    const exchange = thread.exchanges.find((each) => each.id === id);
    return exchange === undefined ? [] : [{ at, exchange, files }];
  });
}

async function until(isMet: () => boolean, what: string): Promise<void> {
  const end = Date.now() + WAIT_MS;
  while (!isMet()) {
    if (Date.now() > end) throw new Error(`no ${what} within ${WAIT_MS} ms`);
    await Bun.sleep(POLL_MS);
  }
}

function changed(before: Map<string, string>, after: Map<string, string>): Record<string, string> {
  return Object.fromEntries([...after].filter(([path, text]) => before.get(path) !== text));
}

function saidOf(message: Said & { id: string }): Said {
  const { id: _, ...said } = message;
  return said;
}

// The posts of the mod, as each change of the exchange shows them, from its start, `doing`, and
// each file that changed before a post, as the worker writes its result once the file holds it.
function stepsOf(seen: Seen[], id: string): Step[] {
  const shown = exchangeIn(seen, id);
  const start = shown.find(({ exchange }) => exchange.state !== "waiting");
  if (start === undefined) return [];
  const steps: Step[] = [];
  let state = "waiting";
  let said = 0;
  let files = seen[seen.findIndex((each) => each.at === start.at) - 1]?.files ?? start.files;
  for (const { at, exchange, files: now } of shown.filter((each) => each.at >= start.at)) {
    const after = at - start.at;
    const written = changed(files, now);
    files = now;
    if (Object.keys(written).length > 0) steps.push({ after, files: written });
    for (const message of (exchange.messages ?? []).slice(said)) {
      steps.push({ after, post: "/messages", body: saidOf(message) });
    }
    said = exchange.messages?.length ?? 0;
    if (exchange.state === state) continue;
    state = exchange.state;
    if (exchange.failed !== undefined) {
      steps.push({ after, post: "/endings", body: { failed: exchange.failed } });
    } else if (exchange.stopped === true) {
      steps.push({ after, post: "/endings", body: { stopped: true } });
    } else {
      steps.push({ after, post: "/states", body: { state } });
    }
    if (state === "done") break;
  }
  return steps;
}

function textsOf(row: Row): string[] {
  const { content } = row.message;
  if (typeof content === "string") return [content];
  const texts = content.flatMap((block) => (block.text === undefined ? [] : [block.text]));
  return [...texts, texts.join("\n")];
}

function threadCalls(rows: Row[]): { agent: string; said: Record<string, unknown> }[] {
  return rows.flatMap((row) => {
    if (
      row.agentId === undefined ||
      row.door !== "response" ||
      typeof row.message.content === "string"
    ) {
      return [];
    }
    return row.message.content
      .filter((block) => block.type === "tool_use" && block.name === "mcp__spot__thread")
      .map((block) => ({ agent: row.agentId as string, said: block.input ?? {} }));
  });
}

function writerOf(rows: Row[], steps: Step[]): string {
  const first = steps.find((step) => "post" in step && step.post === "/messages");
  if (first === undefined || !("body" in first)) return "";
  const body = first.body as Said;
  const call = threadCalls(rows).find(({ said }) =>
    "text" in body
      ? String(said.text ?? "").trim() === body.text
      : JSON.stringify(said.questions ?? []).includes(JSON.stringify(body.questions[0]?.question)),
  );
  return call?.agent ?? "";
}

function promptsTo(rows: Row[], agent: string): string[] {
  return rows
    .filter((row) => row.agentId === agent && row.door === "prompt")
    .flatMap((row) => textsOf(row));
}

// The notes that spot's mod added to the main loop, each the last words of the worker that wrote
// them, in the order they came.
function notesOf(rows: Row[], agent: string): string[] {
  const said = new Set(
    rows.filter((row) => row.agentId === agent && row.door === "response").flatMap(textsOf),
  );
  return rows
    .filter((row) => row.agentId === undefined && row.door === "note")
    .map((row) => textsOf(row)[0] ?? "")
    .filter((note) => said.has(note));
}

function rowsIn(folder: string): Row[] {
  return readdirSync(folder)
    .sort()
    .map((name) => JSON.parse(readFileSync(join(folder, name), "utf-8")) as Row);
}

function modelOf(rows: Row[]): string {
  const answered = rows.find((row) => row.agentId !== undefined && row.door === "response");
  return answered?.origin.model ?? "";
}

function worksOf(messages: readonly Message[], ids: string[], seen: Seen[], rows: Row[]): Work[] {
  const works: Work[] = [];
  const agents = new Map<string, string>();
  const notes = new Map<string, string[]>();
  for (const [index, message] of messages.entries()) {
    const id = ids[index] as string;
    const steps = stepsOf(seen, id);
    let agent: string;
    let asked: string;
    if (message.command === "comment") {
      agent = writerOf(rows, steps);
      asked = promptsTo(rows, agent)[0] ?? "";
    } else {
      const thread = ids[messages.findIndex((each) => each.name === message.to)] as string;
      const route = routeOf("reply");
      if (route?.to !== "worker") throw new Error("spot's mod gives a reply to no worker");
      const given = route.work({ thread, comment: message.params.comment }, id);
      asked = "reply" in given ? given.reply : "";
      agent =
        [...new Set(rows.map((row) => row.agentId))].find(
          (each) =>
            each !== undefined && promptsTo(rows, each).some((text) => text.includes(asked)),
        ) ?? "";
    }
    agents.set(message.name, agent);
    if (!notes.has(agent)) notes.set(agent, notesOf(rows, agent));
    const ended = steps.some((step) => "post" in step && step.post === "/endings");
    const note = ended ? "" : (notes.get(agent)?.shift() ?? "");
    works.push({ name: message.name, agent, asked, steps, note });
  }
  return works;
}

/**
 * Records a real run of spot's workers on `messages`, sent from the page in order, in the demo
 * project `project`, which it changes.
 */
export async function recordRun(project: string, messages: readonly Message[]): Promise<Run> {
  const scratch = mkdtempSync(join(tmpdir(), "spot-record-"));
  const keeper = join(scratch, "keeper");
  const rows = join(scratch, "rows");
  const done = join(scratch, "done");
  mkdirSync(rows);
  try {
    giveOrigin(project, scratch);
    putKeeper(keeper, rows);
    const { session, page } = startSession(project, keeper, done, join(scratch, "session.jsonl"));
    const seen: Seen[] = [];
    let isEnding = false;
    const send = pageOf(await page, project, seen, () => isEnding);
    const ids: string[] = [];
    const isDone = () => ids.every((id) => exchangeIn(seen, id).at(-1)?.exchange.state === "done");
    for (const message of messages) {
      if (message.sent === "once done") await until(isDone, "end of the work before");
      const to =
        message.to === undefined
          ? undefined
          : ids[messages.findIndex((each) => each.name === message.to)];
      ids.push(
        await send(
          message.command,
          to === undefined ? message.params : { thread: to, comment: message.params.comment },
        ),
      );
    }
    await until(isDone, "end of the last work");
    await Bun.sleep(NOTE_MS);
    isEnding = true;
    writeFileSync(done, "");
    await session.exited;
    const kept = rowsIn(rows);
    const version = Bun.spawnSync(["claude", "--version"]).stdout.toString().split(" ")[0] ?? "";
    return { claudeCode: version, model: modelOf(kept), works: worksOf(messages, ids, seen, kept) };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  const [slug, project, out] = Bun.argv.slice(2);
  const played = CASES.find((each) => each.slug === slug);
  if (played === undefined || project === undefined || out === undefined) {
    const slugs = CASES.map((each) => each.slug).join(" or ");
    console.error(
      `Usage: bun dev/spot/tests/e2e/record.ts <${slugs}> <demo project> <record.json>`,
    );
    process.exit(2);
  }
  const run = await recordRun(project, played.messages);
  const repository = join(import.meta.dirname, "..", "..", "..", "..");
  const recording: Recording = {
    ...run,
    how: `Recorded by dev/spot/tests/e2e/record.ts from claude -p ${run.claudeCode} in one session, on tidy as ${relative(repository, played.project)} makes it, given an origin of its own where it had none, so that the workers' pushes land, with --permission-mode bypassPermissions, --setting-sources project,local, which leaves out the settings, plugins, and CLAUDE.md of the user who recorded it, and, loaded by --plugin-dir, spot's plugin and a mod of record.ts's own that kept each row of the session's conversations. The main loop started spot's server by mcp__spot__start and waited, while record.ts sent each message of the case ${played.slug} of case.ts to the server as the page sends it and followed the threads as the page does. For each comment and reply: the worker that spot's mod started for it or sent it to, as the rows of its conversation show; what the mod gave it; each change of its exchange that the server told the page, at its time from the work's start, as the post of the mod that made it; the text of each file of the repository that changed before a post; and the handover note that the mod added to the main loop's conversation.`,
  };
  writeFileSync(out, `${JSON.stringify(recording, null, 1)}\n`);
}
