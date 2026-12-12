// How spot meets the Claude Code session.
import type { AgentReportInput, EngineInterface, HttpResponse, Register, Timer } from "claude-code";
import { isEveryAddress } from "../server/every";
import { WrongMessage } from "../server/message";
import { isDecision, type Decision, type PermissionRequest } from "../server/permission";
import type { Session } from "../server/session";
import type { Ending, State as Stand } from "../server/thread";
import { routeOf, type Asked, type Params } from "./commands";
import { headerOf } from "./header";
import { isPublished } from "./published";
import { keepServed, takeServed, type Served } from "./resume";
import { THREAD_DESCRIPTION, THREAD_INPUT, saidOf, type Said } from "./said";
import { addressOf, startResultOf, judgmentOf, type Judgment } from "./sandbox";
import { Workers } from "./workers";

const PULL_MS = 250;
// The host that the mod's requests name; the Unix socket, not the name, reaches the server.
const SOCKET_URL = "http://spot";
const READY = /^ready (\S+)$/m;
const NO_INPUT = { type: "object", properties: {}, additionalProperties: false };
// The longest that the engine lets a fetch wait; past it, a permission request goes to the
// terminal's dialog.
const PERMISSION_WAIT_MS = 600_000;
const DENIED = "The user denied this on spot's page.";
const WORKER = "spot:worker";

type Running = {
  served: Served;
  url: string;
  socket: string;
  pull: Timer;
  isStopping: boolean;
  ended: Promise<void>;
};
// Also in the server, as server/relay.ts's Command.
type Command = { id: string; command: string; params: Params };

type Call = {
  id: string;
  agentId: string;
  tool: string;
  input: Record<string, unknown>;
  settled: Promise<void>;
};

type PermissionEnded = { id: string; request: string };

type State = {
  running?: Running;
  session: Session;
  isPulling: boolean;
  workers: Workers<Asked>;
  calls: Set<Call>;
  permissionsEnded: PermissionEnded[];
};

// In the form that server/settings.ts checks and the page's api/token.ts reads.
function newToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}

function serve(
  $: EngineInterface,
  env: Record<string, string>,
  stopped: (said: string) => void,
): Promise<string> {
  return new Promise((resolve, reject) => {
    let isReady = false;
    let printed = "";
    let said = "";
    // The stream rejects its first pull alone, where the server can't start, as the engine's types
    // say, so a rejection comes only before the server is ready.
    void (async () => {
      const server = $.process.spawn({ argv: ["bun", `${$.plugin.root}/server/index.ts`], env });
      for await (const { stream, text } of server) {
        if (stream === "stderr") said += text;
        else printed += text;
        const page = isReady ? undefined : READY.exec(printed)?.[1];
        if (page !== undefined) {
          isReady = true;
          resolve(page);
        }
      }
      if (isReady) stopped(said.trim());
      else reject(new Error(said.trim() || "the server stopped before it was ready"));
    })().catch(reject);
  });
}

function inputOf(e: {
  tool: string;
  tool_use_id: string;
  agentId?: string;
}): Record<string, unknown> {
  const { tool: _, tool_use_id: __, agentId: ___, ...input } = e;
  return input;
}

function sameInput(one: Record<string, unknown>, other: unknown): boolean {
  const sorted = (input: object) =>
    JSON.stringify(Object.entries(input).sort(([a], [b]) => a.localeCompare(b)));
  return sorted(one) === sorted(Object(other));
}

// The engine counts no time of a hook's call of $ against the hook's budget, as it would a wait of
// the hook's own.
async function askPage(
  $: EngineInterface,
  socket: string,
  asked: PermissionRequest & { id: string },
): Promise<Decision | undefined> {
  let answered: HttpResponse;
  try {
    answered = await $.http.fetch(`${SOCKET_URL}/permissions`, {
      method: "POST",
      body: JSON.stringify(asked),
      socketPath: socket,
      timeoutMs: PERMISSION_WAIT_MS,
    });
  } catch (error) {
    /* istanbul ignore if -- the engine throws Error alone */
    if (!(error instanceof Error)) throw error;
    return undefined;
  }
  const { decision } = JSON.parse(answered.text) as { decision?: unknown };
  return isDecision(decision) ? decision : undefined;
}

async function postToPage(
  $: EngineInterface,
  state: State,
  path: string,
  message: Record<string, unknown>,
  lost: string,
): Promise<void> {
  if (state.running === undefined) return;
  try {
    await $.http.fetch(`${SOCKET_URL}${path}`, {
      method: "POST",
      body: JSON.stringify(message),
      socketPath: state.running.socket,
    });
  } catch (error) {
    $.ui.toast(`spot: ${lost} didn't reach the page: ${String(error)}`);
  }
}

function postState($: EngineInterface, state: State, id: string, stands: Stand): Promise<void> {
  return postToPage($, state, "/states", { id, state: stands }, "where a comment stands");
}

function postEnding($: EngineInterface, state: State, id: string, ending: Ending): Promise<void> {
  return postToPage($, state, "/endings", { id, ...ending }, "how a worker's work ended");
}

async function modelOf($: EngineInterface, socket: string): Promise<{ model?: string }> {
  const answered = await $.http.fetch(`${SOCKET_URL}/model`, { socketPath: socket });
  const { model } = JSON.parse(answered.text) as { model?: unknown };
  return typeof model === "string" ? { model } : {};
}

async function spawnWorker(
  $: EngineInterface,
  state: State,
  work: Asked & { prompt: string },
): Promise<string | undefined> {
  const chosen = state.running === undefined ? {} : await modelOf($, state.running.socket);
  // TODO(rn@ccpm): start no worker for a work stopped while the model was read, and keep the prompt
  // of each start in flight, for the worker's first turn to find its work by.
  const spawned = await $.agent.spawn({
    subagentType: WORKER,
    prompt: work.prompt,
    description: `spot's comment on ${work.path ?? "no file"}`,
    ...chosen,
  });
  if (spawned.agentId === undefined) return `the worker didn't start: ${spawned.deny}`;
  // TODO(rn@ccpm): where the first turn already tied the worker, this answer only confirms it; where
  // the work was stopped meanwhile, stop the worker.
  state.workers.started(work, spawned.agentId);
  return undefined;
}

// The worker's turn starts before the send resolves, so it counts as working on the reply first.
async function sendReply(
  $: EngineInterface,
  state: State,
  work: Asked & { reply: string },
): Promise<string | undefined> {
  const agentId = state.workers.agentOf(work.thread);
  if (agentId === undefined) {
    return "no worker took this thread in this session, so none goes on with what it found. Send the reply as a new comment.";
  }
  state.workers.started(work, agentId);
  const sent = await $.session.send({ to: { agentId }, text: work.reply });
  return sent.isDelivered ? undefined : `the thread's worker didn't take the reply: ${sent.reason}`;
}

async function startWork($: EngineInterface, state: State, work: Asked): Promise<void> {
  let failed: string | undefined;
  try {
    failed = "prompt" in work ? await spawnWorker($, state, work) : await sendReply($, state, work);
  } catch (error) {
    failed = String(error);
  }
  if (failed === undefined) {
    await postState($, state, work.id, "doing");
    return;
  }
  const following = state.workers.end(work);
  await postEnding($, state, work.id, { failed: `spot: ${failed}` });
  if (following !== undefined) await startWork($, state, following);
}

function takeWork($: EngineInterface, state: State, work: Asked): { taken: true } {
  if (state.workers.take(work)) void startWork($, state, work);
  return { taken: true };
}

async function dispatch($: EngineInterface, state: State, command: Command): Promise<unknown> {
  const route = routeOf(command.command);
  if (route === undefined) return { error: `spot: no command "${command.command}"` };
  if (route.to === "worker") return takeWork($, state, route.work(command.params, command.id));
  if (route.to === "slash") {
    // Claude Code holds the command until the session is idle, as the page shows the user.
    const ran = await $.command.run({ command: route.name });
    return { text: ran.text ?? "" };
  }
  if (route.to === "model") {
    return route.result(await $.model.complete(route.request(command.params)));
  }
  const ran = await $.process.run(["bun", `${$.plugin.root}/scripts/${route.script}.ts`], {
    stdin: JSON.stringify(command.params),
  });
  return ran.exitCode === 0 ? JSON.parse(ran.stdout) : { error: ran.stderr.trim() };
}

function postSession($: EngineInterface, state: State): void {
  void postToPage($, state, "/session", state.session, "the state of the session");
}

function setBusy($: EngineInterface, state: State, isBusy: boolean): void {
  state.session = { ...state.session, isBusy };
  postSession($, state);
}

async function refresh($: EngineInterface, state: State): Promise<void> {
  if (state.running === undefined) return;
  let header: Omit<Session, "isBusy">;
  try {
    header = await headerOf($);
  } catch (error) {
    $.ui.toast(`spot: the page's header can't show the session: ${String(error)}`);
    return;
  }
  // Whether a turn runs as it stands now, as one may have started or ended during the read.
  state.session = { isBusy: state.session.isBusy, ...header };
  postSession($, state);
}

async function runCommand(
  $: EngineInterface,
  state: State,
  socket: string,
  command: Command,
): Promise<void> {
  let result: unknown;
  try {
    result = await dispatch($, state, command);
  } catch (error) {
    // The page that sent the command is the one to hear why it failed.
    result = { error: `spot: ${command.command} failed: ${String(error)}` };
  }
  await $.http.fetch(`${SOCKET_URL}/results`, {
    method: "POST",
    body: JSON.stringify({ id: command.id, result }),
    socketPath: socket,
  });
}

// A worker that the user stops tells the page so itself as it reports.
// TODO(rn@ccpm): stop the work at whatever point it stands, as Workers says where: end a work that
// waits or isn't asked for yet at once, and stop a worker once it's known.
function stopWork($: EngineInterface, state: State, ids: string[]): void {
  for (const agentId of state.workers.agentsOn(ids)) {
    void $.agent.call({ tool: "TaskStop", input: { task_id: agentId } });
  }
  for (const { id } of state.workers.drop(ids)) void postEnding($, state, id, { stopped: true });
}

// The cards' ends go to the server from here, not from the call that asked them, as the engine
// refuses each call of a hook whose dispatch the user ended, as by closing the dialog.
async function pull($: EngineInterface, state: State, socket: string): Promise<void> {
  if (state.isPulling) return;
  state.isPulling = true;
  for (const ended of state.permissionsEnded.splice(0)) {
    void postToPage($, state, "/permission-ends", ended, "how a permission request ended");
  }
  try {
    const taken = await $.http.fetch(`${SOCKET_URL}/commands`, { socketPath: socket });
    for (const command of JSON.parse(taken.text) as Command[]) {
      if (command.command === "stop") stopWork($, state, command.params.exchanges as string[]);
      else void runCommand($, state, socket, command);
    }
  } finally {
    state.isPulling = false;
  }
}

async function start($: EngineInterface, state: State, served: Served): Promise<string> {
  const hooked = await $.process.hookEnv();
  // The session's id in full would take the socket's path past the 103 bytes that
  // server/settings.ts allows.
  const socket = `${hooked.CLAUDE_PLUGIN_DATA}/${hooked.CLAUDE_CODE_SESSION_ID?.slice(0, 8)}.sock`;
  const env = {
    SPOT_TOKEN: served.token,
    SPOT_ADDRESS: served.address,
    SPOT_PORT: served.port,
    SPOT_SOCKET: socket,
    SPOT_DATA:
      hooked.CLAUDE_PLUGIN_DATA ??
      /* istanbul ignore next -- Claude Code names each plugin's data folder */ "",
  };
  // For /spot:dn to wait on. Promise.withResolvers would say it in one line, but the engine's
  // library, ES2023, has none.
  let hasEnded: () => void;
  const ended = new Promise<void>((resolve) => (hasEnded = resolve));
  const page = await serve($, env, (said) => {
    const stopped = state.running;
    stopped?.pull.cancel();
    state.running = undefined;
    hasEnded();
    // The user who ran /spot:dn hears of the stop from its answer.
    if (stopped?.isStopping === true) return;
    $.ui.toast(
      `spot: the server stopped. Run /spot:up to start it again.${said === "" ? "" : ` It said: ${said}`}`,
    );
  });
  const url = `${page}#token=${served.token}`;
  state.running = {
    served: { ...served, port: new URL(page).port },
    url,
    socket,
    pull: $.clock.every(PULL_MS, () => void pull($, state, socket)),
    isStopping: false,
    ended,
  };
  void refresh($, state);
  return url;
}

async function startAgain($: EngineInterface, state: State, sessionId: string): Promise<void> {
  try {
    const served = await takeServed($, sessionId);
    if (served !== undefined) await start($, state, served);
  } catch (error) {
    /* istanbul ignore if -- the engine and spot's code throw Error alone */
    if (!(error instanceof Error)) throw error;
    $.ui.toast(
      `spot: the server didn't start again as the session resumed: ${error.message}. Run /spot:up to start it.`,
    );
  }
}

// SANDBOX_NAME comes from outside the mod, so a value that names no sandbox is refused before the
// server starts. SPOT_ADDRESS goes to the server as it stands, which refuses a wrong one.
async function runStart(
  $: EngineInterface,
  state: State,
): Promise<{ result: string } | { deny: string }> {
  const sandboxName = await $.env.get("SANDBOX_NAME");
  let judgment: Judgment;
  try {
    judgment = judgmentOf(sandboxName);
  } catch (error) {
    return { deny: (error as Error).message };
  }
  const address =
    state.running?.served.address ?? addressOf(judgment, (await $.env.get("SPOT_ADDRESS")) ?? "");
  let url: string;
  try {
    url = state.running?.url ?? (await start($, state, { token: newToken(), address, port: "" }));
  } catch (error) {
    /* istanbul ignore if -- the engine and spot's code throw Error alone */
    if (!(error instanceof Error)) throw error;
    return { deny: `spot: the server didn't start: ${error.message}` };
  }
  // Each /spot:up asks again, as the user publishes the port once an earlier answer said to. A
  // published port can't open the page of a server on one address, so that asks nothing.
  const isPortPublished =
    judgment.isInsideSbx && isEveryAddress(address) && (await isPublished($, url));
  return { result: startResultOf(judgment, address, url, isPortPublished) };
}

async function runStop($: EngineInterface, state: State): Promise<{ result: string }> {
  const running = state.running;
  if (running === undefined) {
    return { result: "spot's server doesn't run in this session, so there was nothing to stop." };
  }
  running.isStopping = true;
  try {
    await $.http.fetch(`${SOCKET_URL}/stop`, { method: "POST", socketPath: running.socket });
  } catch {
    // The server may end before its answer reaches the mod; its end below is what counts.
  }
  await running.ended;
  const { port } = new URL(running.url);
  return {
    result: `spot's server stopped, and port ${port} is free. The next /spot:up goes on where you left off.`,
  };
}

function endingOf(e: AgentReportInput): Ending | undefined {
  if (e.status === "stopped") return { stopped: true };
  if (e.status === "failed") return { failed: "spot: the worker that worked on it failed." };
  return undefined;
}

async function handOver($: EngineInterface, note: string): Promise<void> {
  if (note.trim() === "") return;
  const appended = await $.session.append({
    message: { type: "user", content: [{ type: "text", text: note }] },
  });
  if (appended.deny !== undefined) {
    $.ui.toast(`spot: a worker's handover note didn't reach the session: ${appended.deny}`);
  }
}

export const register: Register = (on) => {
  const state: State = {
    session: { isBusy: false },
    isPulling: false,
    workers: new Workers(),
    calls: new Set(),
    permissionsEnded: [],
  };

  on("session.start", async ($, e, next) => {
    await $.tool.register({
      name: "start",
      description:
        "Starts spot's server for /spot:up, or finds the one this session runs, and gives what /spot:up tells the user, for /spot:up to say in the user's language. Call it only as /spot:up says.",
      inputSchema: NO_INPUT,
    });
    await $.tool.register({
      name: "stop",
      description:
        "Stops spot's server that this session runs, for /spot:dn, and gives what /spot:dn tells the user, for /spot:dn to say in the user's language. Call it only as /spot:dn says.",
      inputSchema: NO_INPUT,
    });
    await $.tool.register({
      name: "thread",
      description: THREAD_DESCRIPTION,
      inputSchema: THREAD_INPUT,
    });
    return next(e);
  });

  on("tool.run", { tool: "mcp__spot__start" }, ($) => runStart($, state));
  on("tool.run", { tool: "mcp__spot__stop" }, ($) => runStop($, state));

  // Served at tool.call, ahead of the permission check, as a worker writes only to its own thread:
  // a card that asked for each message would hold the thread silent until the user allowed it.
  on("tool.call", { tool: "mcp__spot__thread" }, async ($, e) => {
    // TODO(rn@ccpm): refuse the call of a worker whose work was stopped.
    const work = state.workers.workOf(e.agentId);
    if (work === undefined) {
      return { deny: "spot: only a worker that spot started on a comment writes to a thread." };
    }
    let said: Said;
    try {
      said = saidOf(inputOf(e));
    } catch (error) {
      /* istanbul ignore if -- saidOf() throws WrongMessage alone */
      if (!(error instanceof WrongMessage)) throw error;
      return { deny: `spot: ${error.message}` };
    }
    await postToPage($, state, "/messages", { id: work.id, ...said }, "a worker's message");
    return { result: "It's in the thread." };
  });

  // Each tool call of a worker is tracked while it runs, so that a permission request finds the
  // comment or reply of its call, and its card ends once the call goes on, as when the terminal's
  // dialog answered first.
  on("tool.call", async ($, e, next) => {
    const work = state.workers.workOf(e.agentId);
    if (work === undefined) return next(e);
    // TODO(rn@ccpm): refuse each tool call of a worker whose work was stopped, until it ends.
    let settle: () => void;
    const settled = new Promise<void>((resolve) => (settle = resolve));
    const call: Call = {
      id: work.id,
      agentId: e.agentId as string,
      tool: e.tool,
      input: inputOf(e),
      settled,
    };
    state.calls.add(call);
    try {
      return await next(e);
    } finally {
      state.calls.delete(call);
      settle!();
    }
  });

  // The terminal's dialog, where Claude Code shows one, stays open beside the card, and the first
  // answer counts: the page's, returned while the dialog is open, closes it. A hook beneath that
  // decides settles the request, with no card.
  on("classic.PermissionRequest", async ($, e, next) => {
    const beneath = await next(e);
    const call = [...state.calls].find(
      (each) =>
        each.agentId === e.agent_id &&
        each.tool === e.tool_name &&
        sameInput(each.input, e.tool_input),
    );
    if (beneath.decision !== undefined || call === undefined || state.running === undefined) {
      return beneath;
    }
    const asked = {
      id: call.id,
      request: crypto.randomUUID(),
      tool: e.tool_name,
      input: Object(e.tool_input),
    };
    const decision = await Promise.race([
      askPage($, state.running.socket, asked),
      call.settled.then(() => undefined),
    ]);
    if (decision === undefined) {
      state.permissionsEnded.push({ id: call.id, request: asked.request });
      return beneath;
    }
    return {
      decision:
        decision === "allow" ? { behavior: "allow" } : { behavior: "deny", message: DENIED },
    };
  });

  // TODO(rn@ccpm): at a worker's first turn, tie its agent to the work whose prompt it starts with,
  // before its first request to the model, and stop it where that work was stopped.
  on("turn.start", ($, e, next) => {
    if (e.agentId === undefined) setBusy($, state, true);
    return next(e);
  });

  on("turn.complete", ($, e, next) => {
    if (e.agentId !== undefined) return next(e);
    setBusy($, state, false);
    // The turn may have checked out a branch, opened a pull request, and filled the context.
    void refresh($, state);
    return next(e);
  });

  // A worker's report is its handover note, which the main loop reads with its next request, so
  // the main loop's work goes on undisturbed. The next comment or reply on the file starts once the
  // hook has returned, as a worker takes no message sent to it while its report is under way.
  on("agent.report", async ($, e, next) => {
    const work = state.workers.workOf(e.agentId);
    if (work === undefined) return next(e);
    // TODO(rn@ccpm): start the next work on the file only once the page and the session have taken
    // this report and the hook has returned, keeping it in the queue until then.
    const following = state.workers.end(work);
    if (following !== undefined) $.clock.after(0, () => void startWork($, state, following));
    const ending = endingOf(e);
    if (ending === undefined) {
      await postState($, state, work.id, "done");
      await handOver($, e.text);
    } else {
      await postEnding($, state, work.id, ending);
    }
    return { consumed: "spot took the worker's report for the page and the session" };
  });

  // In a new process, `claude --resume` of a session that ran the server starts it again. A /clear,
  // a compaction, or a /resume in this process leaves the server running, and the conversation's
  // context then stands otherwise.
  on("classic.SessionStart", ($, e, next) => {
    if (e.source === "resume" && state.running === undefined) {
      void startAgain($, state, e.session_id);
    } else {
      void refresh($, state);
    }
    return next(e);
  });

  on("session.end", async ($, e, next) => {
    const running = state.running;
    // A /clear or a /resume goes on in this process, with the server; else the process ends, and
    // the server with it.
    if (running !== undefined && e.reason !== "clear" && e.reason !== "resume") {
      // The session ends whatever happens; `claude --resume` then leaves the start to /spot:up.
      await keepServed($, e.resume.id, running.served).catch(() => undefined);
    }
    return next(e);
  });
};
