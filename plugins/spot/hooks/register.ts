// How spot meets the Claude Code session: the tools of /spot:up and /spot:dn, the server's start
// again as the session resumes, and the way each command, prompt, and answer to a card of the page
// goes to the session, each subagent's report goes back to it, the page's stop of a thread's work
// ends that work, and each prompt's progress, questions to choose, permission requests, and answer
// or failure go back to the server.
import type {
  AgentReportInput,
  AgentSpawnArgs,
  AgentSpawnInput,
  EngineInterface,
  HttpResponse,
  ModelForkResult,
  PromptSubmitResult,
  Register,
  Timer,
  TurnCompleteInput,
} from "claude-code";
import type { Answers } from "../server/choice";
import { isEveryAddress } from "../server/every";
import { isDecision, type Decision, type PermissionRequest } from "../server/permission";
import type { Session } from "../server/session";
import type { Ending, Progress as ThreadProgress } from "../server/thread";
import { Changes, isChange } from "./changes";
import { idOfPrompt, reportText, routeOf, type Params } from "./commands";
import { HANDOFF } from "./handoff";
import { headerOf } from "./header";
import { interimAsk, interimText } from "./interim";
import { isPublished } from "./published";
import { keepServed, takeServed, type Served } from "./resume";
import { addressOf, startResultOf, judgmentOf, type Judgment } from "./sandbox";

const PULL_MS = 250;
// The host that the mod's requests name; the Unix socket, not the name, reaches the server.
const SOCKET_URL = "http://spot";
const READY = /^ready (\S+)$/m;
const NO_INPUT = { type: "object", properties: {}, additionalProperties: false };
// The longest that the engine lets a fetch wait; past it, a permission request goes to the
// terminal's dialog.
const PERMISSION_WAIT_MS = 600_000;
const DENIED = "The user denied this on spot's page.";
const STOPPED = "The user stopped this work on spot's page.";

/** The server this session runs. */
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
type Progress = Exclude<ThreadProgress, "taken">;

// 128 random bits in URL-safe Base64 without padding, 22 characters, as server/settings.ts checks
// and the page's api/token.ts reads.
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

type Taken = { submitted: true } | { error: string };
type Waiting = { id: string; text: string; command: string; taken: (result: Taken) => void };

/** How a card of questions ended, which goes to the server under its prompt's id. */
type Ended = { id: string; answers?: Answers };

/** A permission request settled elsewhere than on the page, whose card goes to the server ended. */
type PermissionEnded = { id: string; request: string };

/**
 * A tool call under way in a turn of a prompt of the page, or in a subagent that works on one: the
 * prompt's id, the loop's `agentId`, the tool and its input, and what settles once the call ends.
 */
type Call = {
  id: string;
  agentId?: string;
  tool: string;
  input: Record<string, unknown>;
  settled: Promise<void>;
};

/** A change that waits for the one before it to end, and the prompt whose turn asked for it. */
type HeldChange = { id: string; spawn: AgentSpawnArgs };

/**
 * `prompts` holds the text of each prompt of the page, by its id, `turns` the id of the page's
 * prompt that each turn under way works on, by the turn's id, `handed` the ids of the prompts whose
 * turn handed them to a subagent, `answering` the id of the prompt that each such subagent works
 * on, by the subagent's id, `changes` the change that runs and those held behind it,
 * `isStartingChange` whether the mod itself is starting a held change, `asking` what takes the
 * page's answer to each prompt's waiting card, or undefined where the page stopped the prompt's
 * work, by the prompt's id, `ended` each card that ended since the last pull, `calls` each tool
 * call under way for a prompt of the page, and `permissionsEnded` each permission request settled
 * elsewhere since the last pull.
 */
type State = {
  running?: Running;
  session: Session;
  isPulling: boolean;
  waiting: Waiting[];
  inSession?: string;
  prompts: Map<string, string>;
  turns: Map<string, string>;
  handed: Set<string>;
  answering: Map<string, string>;
  changes: Changes<HeldChange>;
  isStartingChange: boolean;
  asking: Map<string, (answers: Answers | undefined) => void>;
  ended: Ended[];
  calls: Set<Call>;
  permissionsEnded: PermissionEnded[];
};

// The spawn that the mod refuses for a change that waits, as the session's Agent call reads it.
const HELD =
  "spot holds this change until the change before it ends, as changes run one at a time in the order they came, and then starts it; its report comes to you as any subagent's does. End your turn as the comment's instructions say, saying it waits behind an earlier change.";

function hasStarted(state: State, id: string): boolean {
  return [...state.turns.values()].includes(id);
}

// The prompt of the page whose turn the main loop runs, once that turn has started.
function promptOfMainLoop(state: State): string | undefined {
  const id = state.inSession;
  return id !== undefined && hasStarted(state, id) ? id : undefined;
}

// The prompt of the page that the loop `agentId` works on, the main loop's where it's undefined.
function promptOfLoop(state: State, agentId: string | undefined): string | undefined {
  return agentId === undefined ? promptOfMainLoop(state) : state.answering.get(agentId);
}

// The same input whatever the order of its fields.
function sameInput(one: Record<string, unknown>, other: unknown): boolean {
  const sorted = (input: object) =>
    JSON.stringify(Object.entries(input).sort(([a], [b]) => a.localeCompare(b)));
  return sorted(one) === sorted(Object(other));
}

// Opens the request's card on the page and waits for the page's decision, which the server gives
// as its answer; the engine counts no time of a hook's call of $ against the hook's budget, as it
// would a wait of the hook's own. Gives undefined where the page gave none, as where the request
// was settled elsewhere or the wait failed.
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

function postEnding($: EngineInterface, state: State, id: string, ending: Ending): Promise<void> {
  return postToPage($, state, "/answers", { id, ...ending }, "how Claude Code's work ended");
}

function postProgress($: EngineInterface, state: State, id: string, progress: Progress): void {
  void postToPage($, state, "/progress", { id, progress }, "where a comment stands");
}

// Claude Code's quick word of what it's busy with, for the thread of the page's prompt `id`.
async function postInterim(
  $: EngineInterface,
  state: State,
  id: string,
  text: string,
): Promise<void> {
  let forked: ModelForkResult;
  try {
    // No effort named, as a level other than the session's may write the whole conversation to
    // the cache again; the question asks for haste in its place.
    forked = await $.model.fork({ prompt: interimAsk(text) });
  } catch (error) {
    $.ui.toast(`spot: Claude Code's quick word while it's busy failed: ${String(error)}`);
    return;
  }
  const interim = interimText(forked);
  // Claude Code's own answer comes all the same.
  if (interim === undefined) return;
  await postToPage($, state, "/interims", { id, interim }, "Claude Code's quick word");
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

// Submits one prompt of the page at a time, each once the turn of the one before ends, as Claude
// Code may take prompts queued together in one turn, where each needs a turn and an answer of its
// own.
async function submitNext($: EngineInterface, state: State): Promise<void> {
  if (state.inSession !== undefined) return;
  const next = state.waiting.shift();
  if (next === undefined) return;
  // The turn may start before the submission resolves.
  state.inSession = next.id;
  let submitted: PromptSubmitResult;
  try {
    submitted = await $.prompt.submit({ text: next.text });
  } catch (error) {
    state.inSession = undefined;
    next.taken({ error: `spot: ${next.command} failed: ${String(error)}` });
    return submitNext($, state);
  }
  if (submitted.drop === undefined) {
    next.taken({ submitted: true });
    // The submission resolves once the prompt's turn started, or once it was queued.
    if (!hasStarted(state, next.id)) postProgress($, state, next.id, "waiting");
    return;
  }
  state.inSession = undefined;
  next.taken({ error: `spot: Claude Code didn't take the ${next.command}: ${submitted.drop}` });
  return submitNext($, state);
}

async function dispatch($: EngineInterface, state: State, command: Command): Promise<unknown> {
  const route = routeOf(command.command);
  if (route === undefined) return { error: `spot: no command "${command.command}"` };
  if (route.to === "prompt") {
    const text = route.text(command.params, command.id);
    state.prompts.set(command.id, text);
    // Only while a turn runs, as an idle Claude Code takes the prompt at once.
    if (state.session.isBusy) void postInterim($, state, command.id, text);
    const taken = new Promise<unknown>((resolve) => {
      state.waiting.push({ id: command.id, text, command: command.command, taken: resolve });
    });
    void submitNext($, state);
    // Another prompt of the page is in the session, whose turn ends before this one goes.
    if (state.inSession !== command.id) postProgress($, state, command.id, "waiting");
    return taken;
  }
  if (route.to === "slash") {
    // Claude Code holds the command until the session is idle, as the page shows the user.
    const ran = await $.command.run({ command: route.name });
    return { text: ran.text ?? "" };
  }
  if (route.to === "agent") {
    const spawned = await $.agent.spawn({
      subagentType: route.agent,
      prompt: route.text(command.params, command.id),
    });
    return "deny" in spawned ? { error: spawned.deny } : { agentId: spawned.agentId };
  }
  if (route.to === "model") {
    return route.result(await $.model.complete(route.request(command.params)));
  }
  const ran = await $.process.run(["bun", `${$.plugin.root}/scripts/${route.script}.ts`], {
    stdin: JSON.stringify(command.params),
  });
  return ran.exitCode === 0 ? JSON.parse(ran.stdout) : { error: ran.stderr.trim() };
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

// Ends the work on each prompt of the page of `ids`, as the page's Stop or Resolve asks: the main
// loop's turn on one, each subagent that works on one, each held change and each report waiting
// for one, and each card of questions waiting on the page's answer for one. A turn or a subagent
// tells the page how it ended once it ends, and the mod tells it of the rest.
function stopWork($: EngineInterface, state: State, ids: string[]): void {
  for (const [turnId, id] of state.turns) {
    // The turn may end before the abort reaches it, which then tells the page how it ended.
    if (ids.includes(id)) void $.turn.abort({ turnId }).catch(() => undefined);
  }
  for (const [agentId, id] of state.answering) {
    if (ids.includes(id)) void $.agent.call({ tool: "TaskStop", input: { task_id: agentId } });
  }
  const isStopped = (each: { id: string }) => ids.includes(each.id);
  const reports = state.waiting.filter((each) => each.command === "report" && isStopped(each));
  state.waiting = state.waiting.filter((each) => !reports.includes(each));
  for (const { id } of [...state.changes.drop(isStopped), ...reports]) {
    void postEnding($, state, id, { interrupted: true });
  }
  for (const id of ids) state.asking.get(id)?.(undefined);
}

// The cards' ends go to the server from here, not from the call that asked them, as the engine
// refuses each call of a hook whose dispatch the user ended, as by closing the dialog. A subagent's
// report waiting while Claude Code is idle goes to the session from here too, by giveReport.
async function pull($: EngineInterface, state: State, socket: string): Promise<void> {
  void submitNext($, state);
  if (state.isPulling) return;
  state.isPulling = true;
  for (const ended of state.ended.splice(0)) {
    void postToPage($, state, "/choices", ended, "how Claude Code's question ended");
  }
  for (const ended of state.permissionsEnded.splice(0)) {
    void postToPage($, state, "/permission-ends", ended, "how a permission request ended");
  }
  try {
    const taken = await $.http.fetch(`${SOCKET_URL}/commands`, { socketPath: socket });
    for (const command of JSON.parse(taken.text) as Command[]) {
      if (command.command === "choice") {
        state.asking.get(command.id)?.(command.params.answers as Answers);
      } else if (command.command === "stop") {
        stopWork($, state, command.params.exchanges as string[]);
      } else {
        void runCommand($, state, socket, command);
      }
    }
  } finally {
    state.isPulling = false;
  }
}

// An empty port of `served` has the server pick one.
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
  // Settles once the server has ended, which /spot:dn waits for. Promise.withResolvers would say it
  // in one line, but the engine's library, ES2023, has none.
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

// Starts the server again on the same address, port, and token, so that the page left open links
// to it again.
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
  // A server this session already runs keeps the address it started on.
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

const TURN_FAILED = {
  error: "spot: an error ended Claude Code's turn.",
  refusal: "spot: the model refused to go on with the turn.",
};

function endingOf(e: TurnCompleteInput): Ending {
  if (e.reason === "aborted") return { interrupted: true };
  if (e.reason !== "answer") return { failed: TURN_FAILED[e.reason] };
  return {
    answer: e.answer === "" ? `spot: the turn ended without an answer, by ${e.reason}.` : e.answer,
  };
}

function unfinishedOf(e: AgentReportInput): Ending {
  return e.status === "stopped"
    ? { interrupted: true }
    : { failed: "spot: the subagent that worked on it failed." };
}

function promptOf(state: State, id: string): string {
  return state.prompts.get(id) ?? /* istanbul ignore next -- dispatch keeps each prompt */ "";
}

// The report goes to the session in a turn of its own, after the turn under way, and that turn
// works on the prompt as the prompt's own turn did. It waits for the end of the turn under way, or
// else for the next pull, not submitted from the agent.report hook, as Claude Code refuses a prompt
// submitted while that hook runs.
function giveReport($: EngineInterface, state: State, id: string, report: string): void {
  state.waiting.push({
    id,
    text: reportText(id, promptOf(state, id), report),
    command: "report",
    taken: (result) => {
      if ("error" in result) void postEnding($, state, id, { failed: result.error });
    },
  });
}

async function startNextChange($: EngineInterface, state: State): Promise<void> {
  const held = state.changes.next();
  if (held === undefined) return;
  state.isStartingChange = true;
  let spawned: Awaited<ReturnType<EngineInterface["agent"]["spawn"]>>;
  try {
    spawned = await $.agent.spawn(held.spawn);
  } finally {
    state.isStartingChange = false;
  }
  if (spawned.agentId !== undefined) {
    state.changes.started(spawned.agentId);
    state.answering.set(spawned.agentId, held.id);
    return;
  }
  const why =
    spawned.deny ??
    /* istanbul ignore next -- Claude Code starts a subagent or refuses it */ "none started";
  await postEnding($, state, held.id, { failed: `spot: the change didn't start: ${why}` });
  return startNextChange($, state);
}

// The Agent call's own words, for the mod to start the change with once its turn comes.
function spawnOf(e: AgentSpawnInput): AgentSpawnArgs {
  return {
    prompt: e.prompt,
    description: e.description,
    subagentType: e.subagentType,
    model: e.model,
  };
}

function endedFor(
  state: State,
  e: TurnCompleteInput,
): { id: string; isHanded: boolean } | undefined {
  const id = state.turns.get(e.turnId);
  state.turns.delete(e.turnId);
  return id === undefined ? undefined : { id, isHanded: state.handed.delete(id) };
}

async function postTurnEnding(
  $: EngineInterface,
  state: State,
  e: TurnCompleteInput,
): Promise<void> {
  const ended = endedFor(state, e);
  if (ended === undefined) return;
  const { id, isHanded } = ended;
  if (!isHanded) {
    await postEnding($, state, id, endingOf(e));
    return;
  }
  // A note of no text the server refuses, by server/relay.ts's noteOf.
  if (e.reason === "aborted" || e.answer.trim() === "") return;
  await postToPage(
    $,
    state,
    "/handoffs",
    { id, handoff: e.answer },
    "what Claude Code said as it handed the question on",
  );
}

/**
 * spot's mod: gives the session the tools mcp__spot__start and mcp__spot__stop, which /spot:up's
 * and /spot:dn's skills call. Once the server runs, it submits the page's prompts one at a time,
 * tells the model beside each to hand its work to a subagent in the background, runs the subagents
 * of changes one at a time in the order they came, gives each subagent's report back to the session
 * in a turn of its own that works on the prompt, and ends the work on a prompt that the page stops.
 * It posts to the server, under each prompt's id, Claude Code's quick word, where the prompt came
 * while a turn ran, where the prompt stands, each question to choose that its turns ask and how it
 * ended, each permission request that its turns and subagents make and how it ended, the page's
 * decision going back to Claude Code, the sentence a turn ended with as it handed the prompt on,
 * and the answer that the session ended a turn with, or that the turn or the subagent was
 * interrupted or failed; and posts the session as the page's header shows it. It keeps the server
 * as the session ends, and starts it again as `claude --resume` resumes that session.
 */
export const register: Register = (on) => {
  const state: State = {
    session: { isBusy: false },
    isPulling: false,
    waiting: [],
    prompts: new Map(),
    turns: new Map(),
    handed: new Set(),
    answering: new Map(),
    changes: new Changes(),
    isStartingChange: false,
    asking: new Map(),
    ended: [],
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
    return next(e);
  });

  on("tool.run", { tool: "mcp__spot__start" }, ($) => runStart($, state));
  on("tool.run", { tool: "mcp__spot__stop" }, ($) => runStop($, state));

  // Each prompt of the page goes to the model with what HANDOFF tells it, unseen by the user.
  on("prompt.submit", ($, e, next) => {
    if (state.inSession === undefined || idOfPrompt(e.text) !== state.inSession) return next(e);
    return next({ ...e, context: [...(e.context ?? []), HANDOFF] });
  });

  // A subagent that the main loop starts in the turn of a prompt of the page works on that prompt,
  // as HANDOFF asks for one for each comment that needs work; the main loop runs one turn at a
  // time, so the turn is that of the prompt in the session, once it has started. It runs in the
  // background, whatever the call asked, so that the next prompt goes on. A change that comes while
  // another runs waits behind it, and the mod starts it, with this hook passing that start on.
  on("agent.spawn", async ($, e, next) => {
    const id =
      e.parentAgentId === undefined && !state.isStartingChange
        ? promptOfMainLoop(state)
        : undefined;
    if (id === undefined) return next(e);
    const change = isChange(e.description);
    if (change && !state.changes.runOrHold({ id, spawn: spawnOf(e) })) {
      state.handed.add(id);
      return { deny: HELD };
    }
    const spawned = await next({ ...e, background: true });
    if (spawned.agentId === undefined) {
      if (change) void startNextChange($, state);
      return spawned;
    }
    if (change) state.changes.started(spawned.agentId);
    state.handed.add(id);
    state.answering.set(spawned.agentId, id);
    return spawned;
  });

  // The terminal's dialog, which `next` opens, shows the question beside the page's card, and the
  // first answer ends it: the page's, returned while `next` is pending, closes the dialog, as does
  // the page's stop of the work. A question of a turn that the user started in the terminal has no
  // thread, so it stays there.
  on("tool.call", { tool: "AskUserQuestion" }, async ($, e, next) => {
    const id = e.agentId === undefined ? promptOfMainLoop(state) : undefined;
    if (id === undefined || state.running === undefined) return next(e);
    await postToPage(
      $,
      state,
      "/questions",
      { id, questions: e.questions },
      "Claude Code's question",
    );
    const fromPage = new Promise<Answers | undefined>((resolve) => state.asking.set(id, resolve));
    const dialog = next(e);
    const first = await Promise.race([
      fromPage.then((answers) => ({ answers })),
      dialog.then((result) => ({ result })),
    ]);
    state.asking.delete(id);
    if ("answers" in first) {
      if (first.answers === undefined) {
        state.ended.push({ id });
        return { deny: STOPPED };
      }
      state.ended.push({ id, answers: first.answers });
      return { result: { questions: e.questions, answers: first.answers } };
    }
    // A dialog closed with no answer, as by Esc, gives an error in place of the answers.
    const { result } = first;
    const answered = result.deny === undefined && result.isError !== true;
    state.ended.push(answered ? { id, answers: result.result.answers as Answers } : { id });
    return result;
  });

  // Each tool call for a prompt of the page is tracked while it runs, so that a permission request
  // finds the prompt of its call, and its card ends once the call goes on, as when the terminal's
  // dialog answered first.
  on("tool.call", async ($, e, next) => {
    const id = promptOfLoop(state, e.agentId);
    if (id === undefined) return next(e);
    const { tool, tool_use_id: _, agentId, ...input } = e;
    let settle: () => void;
    const settled = new Promise<void>((resolve) => (settle = resolve));
    const call: Call = { id, agentId, tool, input, settled };
    state.calls.add(call);
    try {
      return await next(e);
    } finally {
      state.calls.delete(call);
      settle!();
    }
  });

  // A permission request of a call for a prompt of the page shows as a card in its thread. The
  // terminal's dialog, where Claude Code shows one, stays open beside it, and the first answer
  // counts: the page's, returned while the dialog is open, closes it. A hook beneath that decides
  // settles the request, with no card.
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

  // A turn of the main loop that a prompt of the page started names the prompt's id in its text.
  on("turn.start", ($, e, next) => {
    if (e.agentId === undefined) setBusy($, state, true);
    const id = e.agentId === undefined ? idOfPrompt(e.text) : undefined;
    if (id !== undefined && id === state.inSession) {
      state.turns.set(e.turnId, id);
      postProgress($, state, id, "running");
    }
    return next(e);
  });

  // The report of a subagent that works on a prompt of the page goes to the session in a turn of
  // its own, not into the turn of another prompt that runs as it comes, so that the answer the
  // session writes of it goes to its prompt's thread. A subagent that was stopped or failed has no
  // report to write from, so its thread shows that. Where the server no longer runs, the report
  // goes to the main loop as Claude Code delivers it, so it isn't lost.
  on("agent.report", async ($, e, next) => {
    const id = state.answering.get(e.agentId);
    if (id === undefined) return next(e);
    state.answering.delete(e.agentId);
    if (state.changes.isRunning(e.agentId)) void startNextChange($, state);
    if (state.running === undefined) return next(e);
    if (e.status === "completed") {
      giveReport($, state, id, e.text);
      return { consumed: "spot gives the report to the session in a turn of its own" };
    }
    await postEnding($, state, id, unfinishedOf(e));
    return { consumed: "spot showed in the comment's thread how the subagent ended" };
  });

  on("turn.complete", async ($, e, next) => {
    if (e.agentId !== undefined) return next(e);
    setBusy($, state, false);
    // The turn may have checked out a branch, opened a pull request, and filled the context.
    void refresh($, state);
    const id = state.turns.get(e.turnId);
    await postTurnEnding($, state, e);
    if (id !== undefined && id === state.inSession) {
      state.inSession = undefined;
      void submitNext($, state);
    }
    return next(e);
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
