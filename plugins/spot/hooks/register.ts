// How spot meets the Claude Code session: the tools of /spot:up and /spot:dn, the server's start
// again as the session resumes, and the way each command, prompt, and answer to a card of the page
// goes to the session, each subagent's report goes back to it, the page's stop of a thread's work
// ends that work, and each prompt's progress, questions to choose, permission requests, and answer
// or failure go back to the server.
import type {
  AgentReportInput,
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
import { idOfPrompt, reportText, routeOf, type Params } from "./commands";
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
const WAIT: string = "mcp__spot__wait";
const ID_INPUT = {
  type: "object",
  properties: {
    id: {
      type: "string",
      description: "The id that spot's line of the comment or reply gives in parentheses.",
    },
  },
  required: ["id"],
  additionalProperties: false,
};
// The longest that the engine lets a fetch wait; past it, a permission request goes to the
// terminal's dialog.
const PERMISSION_WAIT_MS = 600_000;
const DENIED = "The user denied this on spot's page.";
const STOPPED = "The user stopped this work on spot's page.";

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

type Ended = { id: string; answers?: Answers };

type PermissionEnded = { id: string; request: string };

type Call = {
  id: string;
  agentId?: string;
  tool: string;
  input: Record<string, unknown>;
  settled: Promise<void>;
};

type State = {
  running?: Running;
  session: Session;
  isPulling: boolean;
  waiting: Waiting[];
  inSession?: string;
  prompts: Map<string, string>;
  turns: Map<string, string>;
  handed: Set<string>;
  // The prompts of the main loop's turn that the turn put after other work.
  deferred: Set<string>;
  // The prompt of each subagent that runs, by its agentId, which its Stop reaches.
  answering: Map<string, string>;
  // The prompt that each subagent's next report answers, kept after it reports, as a message may
  // wake it.
  reportsTo: Map<string, string>;
  asking: Map<string, (answers: Answers | undefined) => void>;
  ended: Ended[];
  calls: Set<Call>;
  permissionsEnded: PermissionEnded[];
};

// An Agent call names the prompt of the page that its subagent works on by the prompt's id at the
// start of its description, as `(<id>) <short description>`, as domain/comments.md tells the
// session.
const NAMED = /^\(([0-9a-f-]{36})\)/;

function hasStarted(state: State, id: string): boolean {
  return [...state.turns.values()].includes(id);
}

function promptOfMainLoop(state: State): string | undefined {
  const id = state.inSession;
  return id !== undefined && hasStarted(state, id) ? id : undefined;
}

function promptOfLoop(state: State, agentId: string | undefined): string | undefined {
  return agentId === undefined ? promptOfMainLoop(state) : state.answering.get(agentId);
}

function sameInput(one: Record<string, unknown>, other: unknown): boolean {
  const sorted = (input: object) =>
    JSON.stringify(Object.entries(input).sort(([a], [b]) => a.localeCompare(b)));
  return sorted(one) === sorted(Object(other));
}

// The server answers with the page's decision, or with none where the request was settled
// elsewhere. The engine counts no time of a hook's call of $ against the hook's budget, as it would
// a wait of the hook's own.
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

// Claude Code may take prompts queued together in one turn, where each prompt of the page needs a
// turn and an answer of its own.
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

// A turn or a subagent tells the page how it ended once it ends, and the mod tells it of the rest.
function stopWork($: EngineInterface, state: State, ids: string[]): void {
  for (const [turnId, id] of state.turns) {
    // The turn may end before the abort reaches it, which then tells the page how it ended.
    if (ids.includes(id)) void $.turn.abort({ turnId }).catch(() => undefined);
  }
  for (const [agentId, id] of state.answering) {
    if (ids.includes(id)) void $.agent.call({ tool: "TaskStop", input: { task_id: agentId } });
  }
  const reports = state.waiting.filter(
    (each) => each.command === "report" && ids.includes(each.id),
  );
  state.waiting = state.waiting.filter((each) => !reports.includes(each));
  for (const { id } of reports) {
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

// As skills/up/SKILL.md has the session read it once the server runs.
function readAgain($: EngineInterface): string {
  return `spot's server still runs, so the comments from its page still come to this session. Read ${$.plugin.root}/domain/comments.md whole before you answer the next of them.`;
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

function promptNamedBy(state: State, description: string): string | undefined {
  const id = NAMED.exec(description)?.[1];
  return id !== undefined && state.prompts.has(id) ? id : undefined;
}

// The subagent `agentId` works on the prompt `id` from now on, so its next report goes to that
// prompt's thread, which shows the work running and whose Stop reaches it.
async function takeUp(
  $: EngineInterface,
  state: State,
  agentId: string,
  id: string,
): Promise<void> {
  state.answering.set(agentId, id);
  state.reportsTo.set(agentId, id);
  // The turn of the prompt hands it on, so its last text is no answer.
  if (id === promptOfMainLoop(state)) {
    state.handed.add(id);
  } else {
    // The prompt's own turn ended with what the page shows as its answer, which the server turns
    // into its handoff.
    await postToPage($, state, "/resumes", { id }, "that a comment's work runs again");
  }
}

function endedFor(
  state: State,
  e: TurnCompleteInput,
): { id: string; isHanded: boolean; isDeferred: boolean } | undefined {
  const id = state.turns.get(e.turnId);
  state.turns.delete(e.turnId);
  if (id === undefined) return undefined;
  return { id, isHanded: state.handed.delete(id), isDeferred: state.deferred.delete(id) };
}

// A note of no text the server refuses, by server/relay.ts's noteOf.
function postHandoff($: EngineInterface, state: State, id: string, handoff: string): Promise<void> {
  if (handoff.trim() === "") return Promise.resolve();
  return postToPage(
    $,
    state,
    "/handoffs",
    { id, handoff },
    "what Claude Code said as it handed the comment on",
  );
}

function postDeferred($: EngineInterface, state: State, id: string): Promise<void> {
  return postToPage($, state, "/defers", { id }, "that a comment waits its turn");
}

async function postTurnEnding(
  $: EngineInterface,
  state: State,
  e: TurnCompleteInput,
): Promise<void> {
  const ended = endedFor(state, e);
  if (ended === undefined) return;
  const { id, isHanded, isDeferred } = ended;
  if (isHanded) {
    if (e.reason !== "aborted") await postHandoff($, state, id, e.answer);
    return;
  }
  if (isDeferred && e.reason === "answer") {
    await postHandoff($, state, id, e.answer);
    await postDeferred($, state, id);
    return;
  }
  await postEnding($, state, id, endingOf(e));
}

// The prompt of the main loop's turn waits its turn once that turn ends, with the turn's text as
// what it said as it handed the prompt on; an earlier prompt's turn has ended with an answer.
async function runWait(
  $: EngineInterface,
  state: State,
  id: string,
): Promise<{ result: string } | { deny: string }> {
  if (!state.prompts.has(id)) {
    return { deny: `spot: no comment or reply of the page has the id "${id}".` };
  }
  if (id === promptOfMainLoop(state)) state.deferred.add(id);
  else await postDeferred($, state, id);
  return {
    result:
      "spot's page shows the comment or reply waiting its turn, until an Agent call names its id.",
  };
}

/**
 * spot's mod: gives the session the tools mcp__spot__start and mcp__spot__stop, which /spot:up's
 * and /spot:dn's skills call, and mcp__spot__wait, which the session calls with a prompt's id as it
 * puts the prompt's work after other work. Once the server runs, it submits the page's prompts one
 * at a time, adding nothing to them; runs in the background each subagent that the main loop's
 * Agent call names a prompt for, by `(<id>) ` at the start of its description, and passes every
 * other Agent call as it came; gives each such subagent's report back to the session in a turn of
 * its own that works on the prompt that the call named, or that a later message to that subagent
 * names, by `(<id>) ` at the start of its summary, as a reply that goes on with it does; and ends
 * the work on a prompt that the page stops. Where such a call or message comes after the turn of
 * the prompt that it names ended, it tells the server that the prompt's work runs again; where the
 * message comes while the subagent runs, it tells the server that the prompt that the subagent
 * worked on passed its work on.
 * It posts to the server, under each prompt's id, Claude Code's quick word, where the prompt came
 * while a turn ran, where the prompt stands, each question to choose that its turns ask and how it
 * ended, each permission request that its turns and subagents make and how it ended, the page's
 * decision going back to Claude Code, the sentence a turn ended with as it handed the prompt on or
 * put its work after other work, and the answer that the session ended a turn with, or that the
 * turn or the subagent was interrupted or failed; and posts the session as the page's header shows
 * it. It keeps the server as the session ends, and starts it again as `claude --resume` resumes
 * that session. After a compaction or a /clear while the server runs, it tells the session to read
 * domain/comments.md again, as Claude Code keeps none of its text.
 */
export const register: Register = (on) => {
  const state: State = {
    session: { isBusy: false },
    isPulling: false,
    waiting: [],
    prompts: new Map(),
    turns: new Map(),
    handed: new Set(),
    deferred: new Set(),
    answering: new Map(),
    reportsTo: new Map(),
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
    await $.tool.register({
      name: "wait",
      description:
        "Shows on spot's page that the work on a comment or reply of the page comes after other work, so its thread shows it waiting its turn, with the sentence that this turn ends with, until an Agent call names its id. Call it as you put that work after other work.",
      inputSchema: ID_INPUT,
    });
    return next(e);
  });

  on("tool.run", { tool: "mcp__spot__start" }, ($) => runStart($, state));
  on("tool.run", { tool: "mcp__spot__stop" }, ($) => runStop($, state));

  // A subagent that the main loop starts on an Agent call that names a prompt of the page works on
  // that prompt, whichever turn the call came in, as the work of a prompt that waits starts in the
  // turn of another prompt or of a report. It runs in the background, whatever the call asked, so
  // that its report comes back by agent.report and the next prompt goes on. An Agent call that names
  // no prompt of the page, such as one of a role that the session runs for its own work, passes as
  // it came, and its report goes to the main loop as Claude Code delivers it. A message that wakes a
  // subagent that reported resumes it with the description of the Agent call that started it, so the
  // resumed run works on the prompt that the subagent worked on last, which the message may have
  // named anew.
  on("agent.spawn", async ($, e, next) => {
    if (e.resume !== undefined) {
      const { agentId } = e.resume;
      const id = state.reportsTo.get(agentId);
      if (id !== undefined) await takeUp($, state, agentId, id);
      return next(e);
    }
    const id = e.parentAgentId === undefined ? promptNamedBy(state, e.description) : undefined;
    if (id === undefined) return next(e);
    const spawned = await next({ ...e, background: true });
    if (spawned.agentId !== undefined) await takeUp($, state, spawned.agentId, id);
    return spawned;
  });

  // A message to a subagent that works or worked on a prompt of the page, whose summary names a
  // prompt of the page by its id at its start, as `(<id>) <short summary>`, has the subagent work on
  // that prompt from now on, as a reply that goes on with the subagent of its thread does. A
  // subagent that still runs takes the message in its run, and the prompt that it worked on passes
  // its work on to the named one; one that reported wakes by agent.spawn.
  on("tool.call", { tool: "SendMessage" }, async ($, e, next) => {
    const agentId = String(e.to);
    const id = promptNamedBy(state, e.summary ?? "");
    const before = state.reportsTo.get(agentId);
    if (id === undefined || before === undefined || before === id) return next(e);
    if (state.answering.has(agentId)) {
      await postToPage($, state, "/passes", { id: before }, "that a comment's work went on");
      await takeUp($, state, agentId, id);
    } else {
      state.reportsTo.set(agentId, id);
    }
    return next(e);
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
  // dialog answered first. A call of wait is answered here, by its name as a value, as Claude Code
  // types a hook that names a tool by the tools that the session had as the mod last loaded, which
  // a session that never registered wait lacks.
  on("tool.call", async ($, e, next) => {
    if (e.tool === WAIT) return runWait($, state, String(Object(e).id));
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
  // context then stands otherwise. Claude Code 2.1.345 keeps of a file that the session read before
  // a compaction only its path, and of it nothing after a /clear, so while the comments of the page
  // still come, the session is told to read again the part that /spot:up had it read.
  on("classic.SessionStart", async ($, e, next) => {
    if (e.source === "resume" && state.running === undefined) {
      void startAgain($, state, e.session_id);
    } else {
      void refresh($, state);
    }
    const given = await next(e);
    if ((e.source !== "compact" && e.source !== "clear") || state.running === undefined) {
      return given;
    }
    return { ...given, additionalContext: [...(given.additionalContext ?? []), readAgain($)] };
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
