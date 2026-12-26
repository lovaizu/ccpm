import { appendFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import * as v from "valibot";
import { routeOf } from "../../../../plugins/spot/hooks/commands";
import type { Question } from "../../../../plugins/spot/contract/thread";
import { parsed } from "../../../../plugins/spot/contract/message";
import type { NamesAsked, PassageAsked } from "../../../../plugins/spot/contract/translation";
import { saidIn, Thread, type Exchange, type Said } from "../../../../plugins/spot/contract/thread";
import { CASES, PLUGIN, type Message } from "./case";
import type { Recording, Step, Work } from "./recorded";

// A worker takes minutes on a fix, and the main loop's wait runs in turns of Bash's longest timeout.
const WAIT_MS = 30 * 60_000;
const POLL_MS = 500;
// The mod adds the last handover note just after the last work shows done.
const NOTE_MS = 5_000;

type Seen = { at: number; thread: Thread; files: Map<string, string> };

const Block = v.object({
  type: v.string(),
  text: v.optional(v.string()),
  name: v.optional(v.string()),
  input: v.optional(v.record(v.string(), v.unknown())),
});
type Block = v.InferOutput<typeof Block>;
const Kept = v.object({
  agentId: v.optional(v.string()),
  door: v.string(),
  origin: v.object({ kind: v.string(), model: v.optional(v.string()) }),
  message: v.object({ content: v.union([v.string(), v.array(Block)]) }),
});
type Row = v.InferOutput<typeof Kept> & { at: number };

const Part = v.object({ id: v.string(), part: v.optional(v.unknown()) });
const Result = v.object({ id: v.string(), result: v.optional(v.unknown()) });

export type TranslationAsked =
  | { command: "passage"; asked: PassageAsked }
  | { command: "names"; asked: NamesAsked };

/** With `editsAsked`, the run allows each edit's card at once, as the user would. */
export type Options = { editsAsked?: true; translation?: readonly TranslationAsked[] };

export type Translated = TranslationAsked & { parts: unknown[]; result: unknown };

/**
 * `sent` in milliseconds from the run's first message to the work's own, and `waited` from its own
 * until it showed Doing.
 */
type Met = Work & { sent: number; waited: number };

type Run = { claudeCode: string; model: string; works: Met[]; translated?: Translated[] };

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
  // One file for each row, named by the time it came, so that the names sort in that order.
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

async function* piecesOf(stream: ReadableStream<Uint8Array>, end: string): AsyncGenerator<string> {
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

// The main loop's wait runs on Bash, and spot's start is the main loop's own call.
const EDITS_ASKED = ["--permission-mode", "default", "--allowedTools", "Bash,mcp__spot__start"];
const NONE_ASKED = ["--permission-mode", "bypassPermissions"];

function startSession(
  project: string,
  keeper: string,
  done: string,
  log: string,
  editsAsked: boolean,
) {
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
      ...(editsAsked ? EDITS_ASKED : NONE_ASKED),
      "--",
      ask,
    ],
    { cwd: project, env, stdout: "pipe", stderr: "pipe" },
  );
  // The stream is read to its end, as a session whose output no one reads stops.
  const page = new Promise<URL>((resolve, reject) => {
    void (async () => {
      for await (const line of piecesOf(session.stdout, "\n")) {
        appendFileSync(log, `${line}\n`);
        const found = /http:\/\/[\d.:]+\/#token=[\w-]+/.exec(line)?.[0];
        if (found !== undefined) resolve(new URL(found));
      }
      reject(new Error(`the session gave no page: ${await new Response(session.stderr).text()}`));
    })();
  });
  return { session, page };
}

type Page = {
  send: (command: string, params: Record<string, unknown>) => Promise<string>;
  parts: Map<string, unknown[]>;
  results: Map<string, unknown>;
};

function pageOf(
  url: URL,
  project: string,
  seen: Seen[],
  isEnding: () => boolean,
  editsAsked: boolean,
): Page {
  const origin = `http://${url.host}`;
  const token = url.hash.slice("#token=".length);
  const headers = { "X-Spot-Token": token, Origin: origin, "Content-Type": "application/json" };
  const parts = new Map<string, unknown[]>();
  const results = new Map<string, unknown>();
  const allowed = new Set<string>();
  const allowOpenCards = (thread: Thread) => {
    for (const { id, permissions } of thread.exchanges) {
      for (const { request, ended } of permissions ?? []) {
        if (ended === true || allowed.has(request)) continue;
        allowed.add(request);
        void fetch(`${origin}/api/permissions`, {
          method: "POST",
          headers,
          body: JSON.stringify({ id, request, decision: "allow" }),
        });
      }
    }
  };
  void (async () => {
    const answer = await fetch(`${origin}/api/events`, { headers: { "X-Spot-Token": token } });
    try {
      if (answer.body === null) throw new Error("the events came with no body");
      for await (const block of piecesOf(answer.body, "\n\n")) {
        const event = /^event: (.*)$/m.exec(block)?.[1];
        const data = /^data: (.*)$/m.exec(block)?.[1];
        if (data === undefined) continue;
        if (event === "part") {
          const { id, part } = v.parse(Part, JSON.parse(data));
          parts.set(id, [...(parts.get(id) ?? []), part]);
        }
        if (event === "result") {
          const { id, result } = v.parse(Result, JSON.parse(data));
          results.set(id, result);
        }
        if (event !== "thread") continue;
        const thread = v.parse(Thread, JSON.parse(data));
        seen.push({ at: Date.now(), thread, files: filesOf(project) });
        if (editsAsked) allowOpenCards(thread);
      }
    } catch (error) {
      // The server ends with the session, and its end ends the events.
      if (!isEnding()) console.error(`record.ts: the page's events ended: ${String(error)}`);
    }
  })();
  const send = async (command: string, params: Record<string, unknown>): Promise<string> => {
    const sent = await fetch(`${origin}/api/commands`, {
      method: "POST",
      headers,
      body: JSON.stringify({ id: crypto.randomUUID(), command, params }),
    });
    if (sent.status !== 202) throw new Error(`the server refused ${command}: ${await sent.text()}`);
    return v.parse(v.object({ id: v.string() }), await sent.json()).id;
  };
  return { send, parts, results };
}

type Shown = { at: number; exchange: Exchange; files: Map<string, string> };

function exchangeIn(seen: Seen[], id: string): Shown[] {
  return seen.flatMap(({ at, thread, files }) => {
    const exchange = thread.exchanges.find((each) => each.id === id);
    return exchange === undefined ? [] : [{ at, exchange, files }];
  });
}

function doingIn(shown: Shown[]): Shown | undefined {
  return shown.find(({ exchange }) => exchange.state !== "waiting");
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

function standingOf(exchange: Exchange, after: number): Step {
  if (exchange.failed !== undefined) {
    return { after, post: "/endings", body: { failed: exchange.failed } };
  }
  if (exchange.stopped === true) return { after, post: "/endings", body: { stopped: true } };
  return { after, post: "/states", body: { state: exchange.state } };
}

// A worker writes its result once the file holds it, so a file that changed comes before the post.
function stepsOf(seen: Seen[], id: string): Step[] {
  const shown = exchangeIn(seen, id);
  const start = doingIn(shown);
  if (start === undefined) return [];
  const steps: Step[] = [];
  let state = "waiting";
  let said = 0;
  let requested = 0;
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
    for (const { request, tool, input } of (exchange.permissions ?? []).slice(requested)) {
      steps.push({ after, post: "/permissions", body: { request, tool, input } });
    }
    requested = exchange.permissions?.length ?? 0;
    if (exchange.state === state) continue;
    state = exchange.state;
    steps.push(standingOf(exchange, after));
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

type Call = { at: number; agent: string; block: Block };

function toolCallsOfWorkers(rows: Row[]): Call[] {
  return rows.flatMap((row) => {
    const { agentId: agent, door, at } = row;
    const { content } = row.message;
    if (agent === undefined || door !== "response" || typeof content === "string") return [];
    return content
      .filter((block) => block.type === "tool_use")
      .map((block) => ({ at, agent, block }));
  });
}

function threadCalls(rows: Row[]): { agent: string; said: Record<string, unknown> }[] {
  return toolCallsOfWorkers(rows)
    .filter(({ block }) => block.name === "mcp__spot__thread")
    .map(({ agent, block }) => ({ agent, said: block.input ?? {} }));
}

function writerOf(rows: Row[], steps: Step[]): string {
  const first = steps.find((step) => "post" in step && step.post === "/messages");
  if (first === undefined || !("body" in first)) return "";
  const body = saidIn(first.body, "a recorded message must hold its text or its card");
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

// A note of spot's mod is the last words of the worker that wrote it.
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
    .map((name) => {
      const path = join(folder, name);
      const message = `${path} must hold a row as the keeper writes it`;
      const kept = parsed(Kept, JSON.parse(readFileSync(path, "utf-8")), message);
      return { ...kept, at: Number(name.split("-")[0]) };
    });
}

function modelOf(rows: Row[]): string {
  const answered = rows.find((row) => row.agentId !== undefined && row.door === "response");
  return answered?.origin.model ?? "";
}

type Posted = { message: Message; id: string; at: number; comment: string };

function idOf(messages: readonly Message[], posted: Posted[], name?: string): string | undefined {
  return name === undefined
    ? undefined
    : posted[messages.findIndex((each) => each.name === name)]?.id;
}

function cardIn(seen: Seen[], thread: string): Question[] {
  const said = seen
    .findLast((each) => each.thread.id === thread)
    ?.thread.exchanges.flatMap((exchange) => exchange.messages ?? []);
  const card = said?.findLast((message) => "questions" in message);
  if (card === undefined || !("questions" in card)) {
    throw new Error(`the thread ${thread} shows no card to pick on`);
  }
  return card.questions;
}

const EDITS: ReadonlySet<unknown> = new Set(["Edit", "Write", "MultiEdit", "NotebookEdit"]);

// A worker may write a file by Bash, as where Bash goes on unasked, and then names it in the
// command, as another worker may in one that only reads it.
function lastWriterOf(
  rows: Row[],
  project: string,
): (path: string, at: number) => string | undefined {
  const calls = toolCallsOfWorkers(rows);
  const names = (block: Block, path: string) =>
    EDITS.has(block.name)
      ? relative(resolve(project), String(block.input?.file_path ?? "")) === path
      : block.name === "Bash" && String(block.input?.command ?? "").includes(path);
  return (path, at) => calls.findLast((call) => call.at <= at && names(call.block, path))?.agent;
}

// Workers on other files change the working tree at the same time, and a worker's checks may leave
// files of their own, such as Python's caches, so a work's files are those its worker wrote.
function ownSteps(steps: Step[], isOwn: (path: string, after: number) => boolean): Step[] {
  return steps.flatMap((step): Step[] => {
    if (!("files" in step)) return [step];
    const files = Object.entries(step.files).filter(([path]) => isOwn(path, step.after));
    return files.length === 0 ? [] : [{ after: step.after, files: Object.fromEntries(files) }];
  });
}

function commentIn(rows: Row[], steps: Step[]): { agent: string; asked: string } {
  const agent = writerOf(rows, steps);
  return { agent, asked: promptsTo(rows, agent)[0] ?? "" };
}

function replyIn(
  rows: Row[],
  params: Record<string, unknown>,
  id: string,
): { agent: string; asked: string } {
  const route = routeOf("reply");
  if (route?.to !== "worker") throw new Error("spot's mod gives a reply to no worker");
  const given = route.work(params, id);
  const asked = "reply" in given ? given.reply : "";
  const agent =
    [...new Set(rows.map((row) => row.agentId))].find(
      (each) => each !== undefined && promptsTo(rows, each).some((text) => text.includes(asked)),
    ) ?? "";
  return { agent, asked };
}

function worksOf(
  messages: readonly Message[],
  posted: Posted[],
  seen: Seen[],
  rows: Row[],
  project: string,
): Met[] {
  const works: Met[] = [];
  const notes = new Map<string, string[]>();
  const writer = lastWriterOf(rows, project);
  const first = posted[0]?.at ?? 0;
  for (const { message, id, at, comment } of posted) {
    const steps = stepsOf(seen, id);
    const { agent, asked } =
      message.command === "comment"
        ? commentIn(rows, steps)
        : replyIn(rows, { thread: idOf(messages, posted, message.to), comment }, id);
    if (!notes.has(agent)) notes.set(agent, notesOf(rows, agent));
    const ended = steps.some((step) => "post" in step && step.post === "/endings");
    const note = ended ? "" : (notes.get(agent)?.shift() ?? "");
    const doing = doingIn(exchangeIn(seen, id))?.at;
    if (doing === undefined) throw new Error(`${message.name} never showed Doing`);
    const own = ownSteps(steps, (path, after) => writer(path, doing + after) === agent);
    const sent = at - first;
    const waited = doing - at;
    works.push({ name: message.name, agent, asked, steps: own, note, sent, waited });
  }
  return works;
}

/**
 * Runs `messages` through spot in a real session of Claude Code on `project`, a git repository.
 * `project` gets an origin of its own where it has none, so that the workers' pushes land.
 */
export async function recordRun(
  project: string,
  messages: readonly Message[],
  options: Options = {},
): Promise<Run> {
  const scratch = mkdtempSync(join(tmpdir(), "spot-record-"));
  const keeper = join(scratch, "keeper");
  const rows = join(scratch, "rows");
  const done = join(scratch, "done");
  mkdirSync(rows);
  let session: ReturnType<typeof startSession>["session"] | undefined;
  try {
    giveOrigin(project, scratch);
    putKeeper(keeper, rows);
    const editsAsked = options.editsAsked === true;
    const log = join(scratch, "session.jsonl");
    const started = startSession(project, keeper, done, log, editsAsked);
    session = started.session;
    const seen: Seen[] = [];
    let isEnding = false;
    const page = pageOf(await started.page, project, seen, () => isEnding, editsAsked);
    const { send, parts, results } = page;
    const translating = await Promise.all(
      (options.translation ?? []).map(async (each) => ({
        each,
        id: await send(each.command, each.asked),
      })),
    );
    const posted: Posted[] = [];
    const isDone = () =>
      posted.every(({ id }) => exchangeIn(seen, id).at(-1)?.exchange.state === "done") &&
      translating.every(({ id }) => results.has(id));
    for (const message of messages) {
      if (message.sent === "once done") await until(isDone, "end of the work before");
      const to = idOf(messages, posted, message.to);
      const { comment } = message.params;
      const text = typeof comment === "string" ? comment : comment(cardIn(seen, to ?? ""));
      const params = to === undefined ? message.params : { thread: to };
      const at = Date.now();
      const id = await send(message.command, { ...params, comment: text });
      posted.push({ message, id, at, comment: text });
    }
    await until(isDone, "end of the last work");
    await Bun.sleep(NOTE_MS);
    isEnding = true;
    writeFileSync(done, "");
    await session.exited;
    const kept = rowsIn(rows);
    const version = Bun.spawnSync(["claude", "--version"]).stdout.toString().split(" ")[0] ?? "";
    const works = worksOf(messages, posted, seen, kept, project);
    const translated = translating.map(({ each, id }) => ({
      ...each,
      parts: parts.get(id) ?? [],
      result: results.get(id),
    }));
    return {
      claudeCode: version,
      model: modelOf(kept),
      works,
      ...(options.translation !== undefined && { translated }),
    };
  } finally {
    // A run that fails leaves no session waiting on the file that would end it.
    session?.kill();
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
    how: `Recorded by dev/spot/tests/e2e/record.ts from claude -p ${run.claudeCode} in one session, on tidy as ${relative(repository, played.project)} makes it, given an origin of its own where it had none, so that the workers' pushes land, with --permission-mode bypassPermissions, --setting-sources project,local, which leaves out the settings, plugins, and CLAUDE.md of the user who recorded it, and, loaded by --plugin-dir, spot's plugin and a mod of record.ts's own that kept each row of the session's conversations. The main loop started spot's server by mcp__spot__start and waited, while record.ts sent each message of the case ${played.slug} of case.ts to the server as the page sends it and followed the threads as the page does. For each comment and reply: when it was sent, from the first message, and how long it showed Waiting before Doing; the worker that spot's mod started for it or sent it to, as the rows of its conversation show; what the mod gave it; each change of its exchange that the server told the page, at its time from the work's start, as the post of the mod that made it; the text of each file of the repository that changed before a post; and the handover note that the mod added to the main loop's conversation.`,
  };
  writeFileSync(out, `${JSON.stringify(recording, null, 1)}\n`);
}
