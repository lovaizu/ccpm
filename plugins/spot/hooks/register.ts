// spot in the Claude Code session: the tool that /spot:up's skill calls, which starts spot's server
// and gives what /spot:up tells the user, the tool that /spot:dn's skill calls, which stops it, the
// start of the server again as the session that it ran in resumes, the pull of each command that
// the page sends, which commands.ts routes, the order in which the page's prompts go to the
// session, one at a time, and where each prompt of the page stands, waiting while Claude Code is
// busy or in the turn that it started, and how that turn ended, which go back to the server under
// that prompt's id; which background subagent answers a question of the page in Claude Code's
// place, the one that the main loop starts in that prompt's turn, whose report then goes to the
// server as that prompt's answer, and to the server alone, and the sentence that the turn that
// handed it on ends with, as a note beside that answer to come, as soon as that turn ends; when
// Claude Code's quick word is
// asked for a prompt of the page, at once while it's busy with a turn, which goes to the server
// under that prompt's id too; which question to choose that the main loop asks shows on the page as
// a card in that prompt's thread, beside the terminal's dialog, and which answer, the page's or the
// dialog's, ends it and reaches Claude Code; and when the session that the page's header shows is
// told to the server: as the server starts, as each turn starts and ends, and once the conversation
// is cleared or compacted.
import type {
  AgentReportInput,
  EngineInterface,
  ModelForkResult,
  PromptSubmitResult,
  Register,
  Timer,
  TurnCompleteInput,
} from "claude-code";
import type { Answers } from "../server/choice";
import { isEveryAddress } from "../server/every";
import type { Session } from "../server/session";
import type { Progress as ThreadProgress } from "../server/thread";
import { idOfPrompt, routeOf, type Params } from "./commands";
import { HANDOFF } from "./handoff";
import { headerOf } from "./header";
import { interimAsk, interimText } from "./interim";
import { isPublished } from "./published";
import { keepServed, takeServed, type Served } from "./resume";
import { addressOf, startResultOf, judgmentOf, type Judgment } from "./sandbox";

// How often the mod asks the server for the page's commands.
const PULL_MS = 250;
// The host that the mod's requests name; the Unix socket, not the name, reaches the server.
const SOCKET_URL = "http://spot";
// What the server prints once it listens: `ready` and the page's address.
const READY = /^ready (\S+)$/m;
// The input schema of the tools start and stop, which take no input.
const NO_INPUT = { type: "object", properties: {}, additionalProperties: false };

/**
 * The server this session runs: where it listens and its token, the page's address, the mod's
 * socket, the pull of the page's commands, whether /spot:dn asked it to stop, and what settles once
 * it has ended.
 */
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
// Where a prompt of the page stands once the mod has it: the steps of server/thread.ts's Progress
// that the mod hears.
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

/**
 * Starts the server, resolving with the page's address once it prints `ready` and the address, and
 * rejecting with what it wrote on its standard error where it stops before that. `stopped` runs,
 * with what it wrote there, once the server stops after it was ready.
 */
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

/** A prompt of the page waiting to go to the session, and what hears whether the session took it. */
type Waiting = { id: string; text: string; command: string; taken: (result: unknown) => void };

/** How a card of questions ended, which goes to the server under its prompt's id. */
type Ended = { id: string; answers?: Answers };

/**
 * The server this session runs, where /spot:up started one, the session as the page's header shows
 * it, whether a pull is under way, the prompts of the page waiting to go to the session, the id of
 * the one in the session whose turn hasn't ended, the id of the prompt that each turn under way
 * started, by the turn's id, the ids of the prompts whose turn under way handed them to a
 * subagent, the id of the prompt that each such subagent answers, by the subagent's id, what takes
 * the page's answer to the card that waits in the thread of each prompt, by the prompt's id, and
 * each card that ended since the last pull.
 */
type State = {
  running?: Running;
  session: Session;
  isPulling: boolean;
  waiting: Waiting[];
  inSession?: string;
  turns: Map<string, string>;
  handed: Set<string>;
  answering: Map<string, string>;
  asking: Map<string, (answers: Answers) => void>;
  ended: Ended[];
};

/** Whether the turn of the main loop that the page's prompt `id` starts has started. */
function hasStarted(state: State, id: string): boolean {
  return [...state.turns.values()].includes(id);
}

/**
 * Posts `message` to the server at `path`, for the page, where the server runs, and tells the user,
 * with `lost`, what didn't reach the page where the server can't take it.
 */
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

/** Posts to the server that the prompt `id` of the page stands at `progress`. */
function postProgress($: EngineInterface, state: State, id: string, progress: Progress): void {
  void postToPage($, state, "/progress", { id, progress }, "where a comment stands");
}

/**
 * Asks a tool-less fork of the session's own conversation to say what it's busy with, of the
 * page's prompt `text`, and posts its reply to the server as Claude Code's quick word in the thread
 * of the prompt `id`. Posts nothing where the fork gives no text, as Claude Code's own answer
 * comes all the same; tells the user where the fork refused the request itself.
 */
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
  if (interim === undefined) return;
  await postToPage($, state, "/interims", { id, interim }, "Claude Code's quick word");
}

/** Posts the session, as the page's header shows it, to the server. */
function postSession($: EngineInterface, state: State): void {
  void postToPage($, state, "/session", state.session, "the state of the session");
}

/** Has the page's header show that a turn of the main conversation runs, or none does. */
function setBusy($: EngineInterface, state: State, isBusy: boolean): void {
  state.session = { ...state.session, isBusy };
  postSession($, state);
}

/**
 * Reads again the branch, its pull request and the context used, where the server runs, for the
 * page's header, telling the user why where they can't be read.
 */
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

/**
 * Submits the first prompt of the page that waits, where none of the page's is in the session, so
 * that each one has a turn of its own, as Claude Code may take prompts queued together in one turn,
 * and its turn's answer is its own. The next goes once that turn ends, or once the session refuses
 * the prompt. A prompt that the session queues behind a turn under way waits, as the server is told.
 */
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

/** Carries out the command by its route in commands.ts, and gives its result for the page. */
async function dispatch($: EngineInterface, state: State, command: Command): Promise<unknown> {
  const route = routeOf(command.command);
  if (route === undefined) return { error: `spot: no command "${command.command}"` };
  if (route.to === "prompt") {
    const text = route.text(command.params, command.id);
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
  const ran = await $.process.run(["bun", `${$.plugin.root}/scripts/${route.script}.ts`], {
    stdin: JSON.stringify(command.params),
  });
  return ran.exitCode === 0 ? JSON.parse(ran.stdout) : { error: ran.stderr.trim() };
}

/** Carries out a command of the page, and posts its result to the server for the page. */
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

/**
 * Posts to the server how each card that ended since the last pull ended, then takes the page's
 * commands: a `choice`, the page's answers to the card in the thread of the prompt of its id, goes
 * to the question that waits there, and is dropped where none waits, as once the dialog answered;
 * every other command runs, its result going to the server. The cards' ends go from here, as the
 * engine refuses each call of a hook whose dispatch the user ended, as by closing the dialog.
 */
async function pull($: EngineInterface, state: State, socket: string): Promise<void> {
  if (state.isPulling) return;
  state.isPulling = true;
  for (const ended of state.ended.splice(0)) {
    void postToPage($, state, "/choices", ended, "how Claude Code's question ended");
  }
  try {
    const taken = await $.http.fetch(`${SOCKET_URL}/commands`, { socketPath: socket });
    for (const command of JSON.parse(taken.text) as Command[]) {
      if (command.command === "choice") {
        state.asking.get(command.id)?.(command.params.answers as Answers);
      } else {
        void runCommand($, state, socket, command);
      }
    }
  } finally {
    state.isPulling = false;
  }
}

/**
 * Starts the server on the address and port of `served`, admitting the page by its token, and gives
 * the page's address. An empty port has the server pick one, which the server this session runs
 * keeps. Rejects with what the server said where it doesn't start.
 */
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

/**
 * Starts the server again as the session `sessionId` resumes, where one ran as it ended, on the
 * same address and port with the same token, so that the page left open links to it again. Tells
 * the user why where it doesn't start.
 */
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

// SANDBOX_NAME comes from outside the mod, so a value that names no sandbox is refused, with what
// it accepts, before the server starts. SPOT_ADDRESS, where the user set it in Claude Code's
// environment, goes to the server as it stands, which refuses a wrong one. The server picks the
// port of a new start.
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

/**
 * Stops the server this session runs, where it runs one, and gives what /spot:dn tells the user
 * once it has ended and its port is free.
 */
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

/**
 * How the page shows the end of a turn: interrupted, where the user interrupted it, whatever
 * Claude Code wrote before; else Claude Code's last text, or why the turn ended without one.
 */
function endingOf(e: TurnCompleteInput): { interrupted: true } | { answer: string } {
  if (e.reason === "aborted") return { interrupted: true };
  return {
    answer: e.answer === "" ? `spot: the turn ended without an answer, by ${e.reason}.` : e.answer,
  };
}

/**
 * How the page shows the report of a subagent: interrupted, where the run was stopped, whatever it
 * wrote before; else the report, or how the run ended without one.
 */
function reportedOf(e: AgentReportInput): { interrupted: true } | { answer: string } {
  if (e.status === "stopped") return { interrupted: true };
  return {
    answer:
      e.text === "" ? `spot: the subagent ended without a report, as it ${e.status}.` : e.text,
  };
}

/**
 * Gives the id of the page's prompt that started the turn of the main loop `e`, with whether that
 * turn handed it to a subagent, and forgets the turn; else undefined.
 */
function endedFor(
  state: State,
  e: TurnCompleteInput,
): { id: string; isHanded: boolean } | undefined {
  const id = state.turns.get(e.turnId);
  state.turns.delete(e.turnId);
  return id === undefined ? undefined : { id, isHanded: state.handed.delete(id) };
}

/**
 * Posts to the server how the turn of the main loop `e` ended, where a prompt of the page started
 * it, as endedFor gives it: the end of a turn that handed the prompt on to none, as the prompt's
 * answer; and the sentence that a turn that handed it on ends with as the note beside the answer
 * to come, where it ends with one that the user didn't interrupt.
 */
async function postEnding($: EngineInterface, state: State, e: TurnCompleteInput): Promise<void> {
  const ended = endedFor(state, e);
  if (ended === undefined) return;
  const { id, isHanded } = ended;
  if (!isHanded) {
    await postToPage($, state, "/answers", { id, ...endingOf(e) }, "Claude Code's answer");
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
 * Gives the session the tools mcp__spot__start, which /spot:up's skill calls, and mcp__spot__stop,
 * which /spot:dn's calls, and serves them; once the server runs, submits the page's prompts one at
 * a time, and posts to the server under each prompt's id Claude Code's quick word of what it's
 * busy with, where the prompt came while a turn ran and the fork gave one, whether it waits
 * while Claude Code is busy, once the turn of the main loop that it started runs, and how that turn
 * ended, or, where the turn handed the prompt to a subagent, the sentence that the turn ends with
 * and the subagent's report, which the main loop then never gets, each question to choose that the
 * main loop asks in that turn, with how it ended, and the session as the page's header shows it;
 * answers such a question with the page's answers where they come before the terminal's dialog
 * answers, which closes the dialog; tells the model,
 * beside each prompt of the page, to hand a question to a subagent in the background and to make a
 * change itself, and runs each subagent that the main loop starts in such a prompt's turn in the
 * background; keeps the server as the session ends, and starts it again as `claude --resume`
 * resumes that session.
 */
export const register: Register = (on) => {
  const state: State = {
    session: { isBusy: false },
    isPulling: false,
    waiting: [],
    turns: new Map(),
    handed: new Set(),
    answering: new Map(),
    asking: new Map(),
    ended: [],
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

  // A subagent that the main loop starts in the turn of a prompt of the page answers that prompt,
  // as HANDOFF asks for one for a question and none for a change; the main loop runs one turn at a
  // time, so the turn is that of the prompt in the session, once it has started. It runs in the
  // background, whatever the call asked, so that the next prompt goes on.
  on("agent.spawn", async ($, e, next) => {
    const id = e.parentAgentId === undefined ? state.inSession : undefined;
    if (id === undefined || !hasStarted(state, id)) return next(e);
    const spawned = await next({ ...e, background: true });
    if (spawned.agentId !== undefined) {
      state.handed.add(id);
      state.answering.set(spawned.agentId, id);
    }
    return spawned;
  });

  // A question to choose that the main loop asks in the turn of a prompt of the page shows as a card
  // in that prompt's thread, while the terminal's dialog, which `next` opens, shows it too. The
  // first answer ends the question: the page's, returned as the dialog's result while `next` is
  // pending, which closes the dialog, or the dialog's, which a later answer of the page's finds no
  // question for. A question of a turn that the user started in the terminal has no thread, so it
  // stays in the dialog alone.
  on("tool.call", { tool: "AskUserQuestion" }, async ($, e, next) => {
    const id = e.agentId === undefined ? state.inSession : undefined;
    if (id === undefined || !hasStarted(state, id) || state.running === undefined) return next(e);
    await postToPage(
      $,
      state,
      "/questions",
      { id, questions: e.questions },
      "Claude Code's question",
    );
    const fromPage = new Promise<Answers>((resolve) => state.asking.set(id, resolve));
    const dialog = next(e);
    const first = await Promise.race([
      fromPage.then((answers) => ({ answers })),
      dialog.then((result) => ({ result })),
    ]);
    state.asking.delete(id);
    if ("answers" in first) {
      state.ended.push({ id, answers: first.answers });
      return { result: { questions: e.questions, answers: first.answers } };
    }
    // A dialog closed with no answer, as by Esc, gives an error in place of the answers.
    const { result } = first;
    const answered = result.deny === undefined && result.isError !== true;
    state.ended.push(answered ? { id, answers: result.result.answers as Answers } : { id });
    return result;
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

  // The report of a subagent that answers a prompt of the page goes to that prompt's thread, and
  // the main loop never gets it, so that what the main loop would write of it shows neither in the
  // thread of another prompt whose turn runs as it comes nor in a turn of its own. Where the server
  // no longer runs, the report goes to the main loop as Claude Code delivers it, so it isn't lost.
  on("agent.report", async ($, e, next) => {
    const id = state.answering.get(e.agentId);
    if (id === undefined || state.running === undefined) return next(e);
    state.answering.delete(e.agentId);
    await postToPage($, state, "/answers", { id, ...reportedOf(e) }, "Claude Code's answer");
    return { consumed: "spot showed the report in the thread of the comment that it answers" };
  });

  on("turn.complete", async ($, e, next) => {
    if (e.agentId !== undefined) return next(e);
    setBusy($, state, false);
    // The turn may have checked out a branch, opened a pull request, and filled the context.
    void refresh($, state);
    const id = state.turns.get(e.turnId);
    await postEnding($, state, e);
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
