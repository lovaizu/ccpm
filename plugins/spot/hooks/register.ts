// What spot does as Claude Code tells it something, and as the page commands.
import type { AgentReportInput, EngineInterface, Register } from "claude-code";
import type { Command } from "../contract/commands";
import { WrongMessage } from "../contract/message";
import type { ToldByMod } from "../contract/mod";
import type { SessionStatus } from "../contract/session";
import type { Decision, Ending, Said, State as Stand, Thread } from "../contract/thread";
import {
  type Asked,
  messageTold,
  reviewTold,
  saidOf,
  talkOf,
  THREAD_DESCRIPTION,
  THREAD_INPUT,
  withNews,
  withReview,
  workOf,
} from "./domain/prompts";
import {
  type Completed,
  type Completion,
  namesCame,
  namesRequest,
  passageEnded,
  passagePartsOf,
  passageRequest,
} from "./domain/translation";
import { Heard, type Post, Untold, Workers } from "./domain/workers";
import { Refused, serverClient, Unreached } from "./infra/serverClient";
import { type Around, down, keep, resume, type Server, up } from "./lifecycle";

const NO_INPUT = { type: "object", properties: {}, additionalProperties: false };
const DENIED = "The user denied this on spot's page.";
const WORKER = "spot:worker";

type Call = {
  id: string;
  agentId: string;
  tool: string;
  input: Record<string, unknown>;
  settled: Promise<void>;
};

type PermissionEnded = { id: string; request: string };

type Mod = {
  server: Server;
  status: SessionStatus;
  isPulling: boolean;
  // Why the last pull of the page's commands was refused, so that the terminal says it once.
  pullRefusal?: string;
  workers: Workers<Asked>;
  heard: Heard;
  review: Thread[];
  // The main loop is told the review once in each conversation, as the server first runs in it.
  isReviewOwed: boolean;
  untold: Untold;
  calls: Set<Call>;
  permissionsEnded: PermissionEnded[];
};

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

// The server's client says what the server or the engine did; any other error names its kind.
function whyOf(error: unknown): string {
  return error instanceof Refused || error instanceof Unreached ? error.message : String(error);
}

/** Of what the page only shows, which is dropped with no word while no server runs. */
async function tellPage(
  $: EngineInterface,
  mod: Mod,
  told: ToldByMod,
  what: string,
): Promise<void> {
  const socket = mod.server.running?.socket;
  if (socket === undefined) return;
  try {
    await serverClient($, socket).tell(told);
  } catch (error) {
    $.ui.toast(`spot: ${what} didn't reach the page: ${whyOf(error)}`);
  }
}

function lackOf({ told, where }: Post): string {
  const place = where ?? "no file";
  if (told.to === "/messages") return `the thread on ${place} lacks a worker's message`;
  let stands: string;
  if (told.to === "/states") stands = told.state === "done" ? "is done" : "is under way";
  else stands = "stopped" in told.ending ? "was stopped" : `failed (${told.ending.failed})`;
  return `the work on ${place} ${stands}, but the page doesn't show it`;
}

function tellLack($: EngineInterface, post: Post, refused: Refused): void {
  $.ui.toast(`spot: ${lackOf(post)}: ${refused.message}`);
}

/**
 * Tells the server what's still untold of the threads, and `post` after it. What no server answers
 * is kept for a later telling. Gives why the server refused `post`, where it did.
 */
async function tellThreads(
  $: EngineInterface,
  mod: Mod,
  post?: Post,
): Promise<Refused | undefined> {
  let refusal: Refused | undefined;
  await mod.untold.tell(post, async (each) => {
    const socket = mod.server.running?.socket;
    if (socket === undefined) return false;
    try {
      await serverClient($, socket).tell(each.told);
    } catch (error) {
      if (error instanceof Unreached) return false;
      /* istanbul ignore if -- the server's client refuses a telling by these two alone */
      if (!(error instanceof Refused)) throw error;
      if (each === post) refusal = error;
      else tellLack($, each, error);
    }
    return true;
  });
  return refusal;
}

// Where no tool call waits to hear of the refusal.
async function tellStands($: EngineInterface, mod: Mod, post: Post): Promise<void> {
  const refused = await tellThreads($, mod, post);
  if (refused !== undefined) tellLack($, post, refused);
}

function tellState($: EngineInterface, mod: Mod, work: Asked, state: Stand): Promise<void> {
  if (state === "done") mod.untold.ended(work.id);
  const told = { to: "/states", id: work.id, state } as const;
  return tellStands($, mod, { told, thread: work.thread, where: work.where });
}

function tellEnding($: EngineInterface, mod: Mod, work: Asked, ending: Ending): Promise<void> {
  mod.untold.ended(work.id);
  const told = { to: "/endings", id: work.id, ending } as const;
  return tellStands($, mod, { told, thread: work.thread, where: work.where });
}

// While no server runs, the page takes nothing new, so the review as the mod last read it stands
// for work that waited behind another work on its file.
async function reviewFrom($: EngineInterface, mod: Mod): Promise<Thread[]> {
  const socket = mod.server.running?.socket;
  if (socket !== undefined) mod.review = await serverClient($, socket).review();
  return mod.review;
}

async function keepReview($: EngineInterface, mod: Mod): Promise<void> {
  try {
    await reviewFrom($, mod);
  } catch (error) {
    /* istanbul ignore if -- the engine and spot's code throw Error alone */
    if (!(error instanceof Error)) throw error;
    $.ui.toast(
      `spot: the review wasn't read before the server stopped, so work that waits behind another work on its file starts with the review as spot read it earlier: ${error.message}`,
    );
  }
}

async function tellMainLoop($: EngineInterface, text: string, what: string): Promise<void> {
  if (text.trim() === "") return;
  const appended = await $.session.append({
    message: { type: "user", content: [{ type: "text", text }] },
  });
  if (appended.deny !== undefined) {
    $.ui.toast(`spot: ${what} didn't reach the session: ${appended.deny}`);
  }
}

async function tellReview($: EngineInterface, mod: Mod): Promise<void> {
  mod.isReviewOwed = false;
  let told: string | undefined;
  try {
    told = reviewTold(talkOf(await reviewFrom($, mod)));
  } catch (error) {
    /* istanbul ignore if -- the engine and spot's code throw Error alone */
    if (!(error instanceof Error)) throw error;
    $.ui.toast(`spot: what was said on the page didn't reach the session: ${error.message}`);
    return;
  }
  if (told !== undefined) await tellMainLoop($, told, "what was said on the page");
}

// A worker that the user stops tells the page so itself as it reports.
function stopWorker($: EngineInterface, agentId: string): void {
  void $.agent.call({ tool: "TaskStop", input: { task_id: agentId } });
}

async function spawnWorker(
  $: EngineInterface,
  mod: Mod,
  work: Asked & { prompt: string },
): Promise<Ending | undefined> {
  const socket = mod.server.running?.socket;
  const model = socket === undefined ? undefined : await serverClient($, socket).model();
  const threads = await reviewFrom($, mod);
  const news = mod.heard.first(work.thread, talkOf(threads), work.id);
  if (mod.workers.isStopped(work)) return { stopped: true };
  const spawned = await $.agent.spawn({
    subagentType: WORKER,
    prompt: withReview(work.prompt, news.talks),
    description: `spot's comment on ${work.path ?? "no file"}`,
    ...(model !== undefined && { model }),
  });
  if (spawned.agentId === undefined) {
    return { failed: `spot: the worker didn't start: ${spawned.deny}` };
  }
  news.taken();
  if (mod.workers.isStopped(work)) stopWorker($, spawned.agentId);
  mod.workers.started(work, spawned.agentId);
  return undefined;
}

// The worker's turn starts before the send resolves, so it counts as working on the reply first.
async function sendReply(
  $: EngineInterface,
  mod: Mod,
  work: Asked & { reply: string },
): Promise<Ending | undefined> {
  const agentId = mod.workers.agentOf(work.thread);
  if (agentId === undefined) {
    return {
      failed:
        "spot: no worker took this thread in this session, so none goes on with what it found. Send the reply as a new comment.",
    };
  }
  const news = mod.heard.since(work.thread, talkOf(await reviewFrom($, mod)));
  mod.workers.started(work, agentId);
  const sent = await $.session.send({ to: { agentId }, text: withNews(work.reply, news.talks) });
  if (!sent.isDelivered) {
    return { failed: `spot: the thread's worker didn't take the reply: ${sent.reason}` };
  }
  news.taken();
  return undefined;
}

async function startWork($: EngineInterface, mod: Mod, work: Asked): Promise<void> {
  let ending: Ending | undefined;
  try {
    ending = "prompt" in work ? await spawnWorker($, mod, work) : await sendReply($, mod, work);
  } catch (error) {
    ending = { failed: `spot: ${whyOf(error)}` };
  }
  if (ending === undefined) {
    await tellState($, mod, work, "doing");
    return;
  }
  const following = mod.workers.end(work);
  await tellEnding($, mod, work, ending);
  if (following !== undefined) await startWork($, mod, following);
}

// Taken before the main loop is told, so that a stop sent meanwhile finds the work.
async function takeWork($: EngineInterface, mod: Mod, work: Asked): Promise<{ taken: true }> {
  mod.untold.took(work.id);
  const isFirst = mod.workers.take(work);
  await tellMainLoop($, work.told, "a comment or reply of the page");
  if (isFirst) void startWork($, mod, work);
  return { taken: true };
}

// Each part reaches the server before the next is read, so that the page gets them in the model's
// order, and the answer after them.
async function askModel(
  $: EngineInterface,
  mod: Mod,
  id: string,
  asked: {
    request: Completion;
    partsOf?: (nextWritten: string) => unknown[];
    result: (completed: Completed) => unknown;
  },
): Promise<unknown> {
  const reply = $.model.stream(asked.request);
  for await (const { text } of reply) {
    const part = asked.partsOf?.(text) ?? [];
    if (part.length > 0) {
      await tellPage($, mod, { to: "/parts", id, part }, "part of a translation");
    }
  }
  return asked.result(await reply.result);
}

// The `model` calls run through the session's own client, which counts toward its cost.
async function dispatch(
  $: EngineInterface,
  mod: Mod,
  command: Exclude<Command, { command: "stop" }>,
): Promise<unknown> {
  switch (command.command) {
    case "comment":
    case "reply":
      return takeWork($, mod, workOf(command));
    case "passage": {
      const { params } = command;
      return askModel($, mod, command.id, {
        request: passageRequest(params),
        partsOf: passagePartsOf(params),
        result: (completed) => passageEnded(completed, params),
      });
    }
    case "names":
      return askModel($, mod, command.id, {
        request: namesRequest(command.params),
        result: namesCame,
      });
    case "compact":
    case "clear": {
      // Claude Code holds the command until the session is idle, as the page shows the user.
      const ran = await $.command.run({ command: command.command });
      return { text: ran.text ?? "" };
    }
  }
}

function tellSession($: EngineInterface, mod: Mod): void {
  void tellPage($, mod, { to: "/session", status: mod.status }, "the state of the session");
}

function setBusy($: EngineInterface, mod: Mod, isBusy: boolean): void {
  mod.status = { ...mod.status, isBusy };
  tellSession($, mod);
}

async function refresh($: EngineInterface, mod: Mod): Promise<void> {
  if (mod.server.running?.socket === undefined) return;
  let usage: Awaited<ReturnType<EngineInterface["session"]["usage"]>>;
  try {
    usage = await $.session.usage();
  } catch (error) {
    $.ui.toast(`spot: the page's header can't show the context used: ${String(error)}`);
    return;
  }
  const { tokens, window, percent } = usage.context;
  // Whether a turn runs as it stands now, as one may have started or ended during the read.
  mod.status = {
    isBusy: mod.status.isBusy,
    ...(tokens !== undefined && percent !== undefined && { context: { tokens, window, percent } }),
  };
  tellSession($, mod);
}

async function runCommand(
  $: EngineInterface,
  mod: Mod,
  command: Exclude<Command, { command: "stop" }>,
): Promise<void> {
  let result: unknown;
  try {
    result = await dispatch($, mod, command);
  } catch (error) {
    // The page that sent the command is the one to hear why it failed.
    result = { error: `spot: ${command.command} failed: ${whyOf(error)}` };
  }
  const told = { to: "/results", id: command.id, result } as const;
  await tellPage($, mod, told, `the result of ${command.command}`);
}

function stopWork($: EngineInterface, mod: Mod, ids: string[]): void {
  for (const agentId of mod.workers.agentsOn(ids)) stopWorker($, agentId);
  for (const work of mod.workers.drop(ids)) void tellEnding($, mod, work, { stopped: true });
}

// The cards' ends go to the server from here, not from the call that asked them, as the engine
// refuses each call of a hook whose dispatch the user ended, as by closing the dialog.
async function pull($: EngineInterface, mod: Mod, socket: string): Promise<void> {
  if (mod.isPulling) return;
  mod.isPulling = true;
  for (const ended of mod.permissionsEnded.splice(0)) {
    const told = { to: "/permission-ends", ...ended } as const;
    void tellPage($, mod, told, "how a permission request ended");
  }
  let commands: Command[] = [];
  try {
    commands = await serverClient($, socket).commands();
    mod.pullRefusal = undefined;
  } catch (error) {
    // One that no server answered is left to the next pull.
    const why = whyOf(error);
    if (!(error instanceof Unreached) && why !== mod.pullRefusal) {
      mod.pullRefusal = why;
      $.ui.toast(`spot: the page's commands didn't reach the session: ${why}`);
    }
    mod.isPulling = false;
    return;
  }
  for (const command of commands) {
    if (command.command === "stop") stopWork($, mod, command.params.exchanges);
    else void runCommand($, mod, command);
  }
  // The server answers, so it takes what got no answer before.
  await tellThreads($, mod);
  mod.isPulling = false;
}

// The terminal's dialog, where Claude Code shows one, stays open beside the card, and the first
// answer counts: the page's, returned while the dialog is open, closes it.
async function decisionOnCard(
  $: EngineInterface,
  mod: Mod,
  socket: string,
  call: Call,
): Promise<Decision | undefined> {
  const request = crypto.randomUUID();
  const asked = { id: call.id, request, tool: call.tool, input: call.input };
  let decision: Decision | undefined;
  try {
    decision = await Promise.race([
      serverClient($, socket).ask(asked),
      call.settled.then(() => undefined),
    ]);
  } catch (error) {
    // A server that didn't answer has stopped, or the wait is over, and its card may be open.
    if (!(error instanceof Unreached)) {
      $.ui.toast(`spot: no card shows the permission request on spot's page: ${whyOf(error)}`);
      return undefined;
    }
  }
  if (decision === undefined && mod.server.running?.socket !== undefined) {
    mod.permissionsEnded.push({ id: call.id, request });
  }
  return decision;
}

function endingOf(e: AgentReportInput): Ending | undefined {
  if (e.status === "stopped") return { stopped: true };
  if (e.status === "failed") return { failed: "spot: the worker that worked on it failed." };
  return undefined;
}

function aroundServer($: EngineInterface, mod: Mod): Around {
  return {
    working: () => mod.untold.working(),
    tick: (socket) => void pull($, mod, socket),
    started: async () => {
      await tellThreads($, mod);
      if (mod.isReviewOwed) await tellReview($, mod);
      void refresh($, mod);
    },
    // The next server ends the cards that it finds open.
    ended: () => void mod.permissionsEnded.splice(0),
  };
}

export const register: Register = (on) => {
  const mod: Mod = {
    server: {},
    status: { isBusy: false },
    isPulling: false,
    workers: new Workers(),
    heard: new Heard(),
    review: [],
    // The session's first conversation starts before any server runs.
    isReviewOwed: true,
    untold: new Untold(),
    calls: new Set(),
    permissionsEnded: [],
  };

  on("session.start", async ($, e, next) => {
    await $.tool.register({
      name: "start",
      description:
        "Starts spot's server for /spot:up, or finds the one this session runs, and gives what /spot:up tells the user, for /spot:up to say in the user's language. Call it only as /spot:up says, and run /spot:up to start spot's page.",
      inputSchema: NO_INPUT,
    });
    await $.tool.register({
      name: "stop",
      description:
        "Stops spot's server that this session runs, for /spot:dn, and gives what /spot:dn tells the user, for /spot:dn to say in the user's language. Call it only as /spot:dn says, and run /spot:dn to stop spot's page.",
      inputSchema: NO_INPUT,
    });
    await $.tool.register({
      name: "thread",
      description: THREAD_DESCRIPTION,
      inputSchema: THREAD_INPUT,
    });
    return next(e);
  });

  on("tool.run", { tool: "mcp__spot__start" }, ($) => up($, mod.server, aroundServer($, mod)));
  on("tool.run", { tool: "mcp__spot__stop" }, ($) => down($, mod.server, () => keepReview($, mod)));

  // Served at tool.call, ahead of the permission check, as a worker writes only to its own thread:
  // a card that asked for each message would hold the thread silent until the user allowed it.
  on("tool.call", { tool: "mcp__spot__thread" }, async ($, e) => {
    const work = mod.workers.workOf(e.agentId);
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
    const refused = await tellThreads($, mod, {
      told: { to: "/messages", id: work.id, said },
      thread: work.thread,
      where: work.where,
    });
    if (refused !== undefined) {
      return {
        deny: `spot: your message isn't in the thread: ${refused.message}. Post it again.`,
      };
    }
    await tellMainLoop($, messageTold(work.where, said), "a worker's message");
    return { result: "It's in the thread." };
  });

  // Each tool call of a worker is tracked while it runs, so that a permission request finds the
  // comment or reply of its call, and its card ends once the call goes on, as when the terminal's
  // dialog answered first.
  on("tool.call", async ($, e, next) => {
    const { agentId } = e;
    const work = mod.workers.workOf(agentId);
    if (agentId === undefined || work === undefined) return next(e);
    let settle = /* istanbul ignore next -- the promise replaces it at once */ () => {};
    const settled = new Promise<void>((resolve) => {
      settle = resolve;
    });
    const call: Call = { id: work.id, agentId, tool: e.tool, input: inputOf(e), settled };
    mod.calls.add(call);
    try {
      return await next(e);
    } finally {
      mod.calls.delete(call);
      settle();
    }
  });

  // A hook beneath that decides settles the request, with no card.
  on("classic.PermissionRequest", async ($, e, next) => {
    const beneath = await next(e);
    const call = [...mod.calls].find(
      (each) =>
        each.agentId === e.agent_id &&
        each.tool === e.tool_name &&
        sameInput(each.input, e.tool_input),
    );
    const socket = mod.server.running?.socket;
    if (beneath.decision !== undefined || call === undefined || socket === undefined) {
      return beneath;
    }
    const decision = await decisionOnCard($, mod, socket, call);
    if (decision === undefined) return beneath;
    return {
      decision:
        decision === "allow" ? { behavior: "allow" } : { behavior: "deny", message: DENIED },
    };
  });

  on("turn.start", ($, e, next) => {
    if (e.agentId === undefined) setBusy($, mod, true);
    return next(e);
  });

  on("turn.complete", ($, e, next) => {
    if (e.agentId !== undefined) return next(e);
    setBusy($, mod, false);
    // The turn may have checked out a branch, opened a pull request, and filled the context.
    void refresh($, mod);
    return next(e);
  });

  // A worker's report is its handover note, which the main loop reads with its next request, so
  // the main loop's work goes on undisturbed. The next comment or reply on the file starts once the
  // hook has returned, as a worker takes no message sent to it while its report is under way.
  on("agent.report", async ($, e, next) => {
    const work = mod.workers.workOf(e.agentId);
    if (work === undefined) return next(e);
    const following = mod.workers.end(work);
    if (following !== undefined) $.clock.after(0, () => void startWork($, mod, following));
    const ending = endingOf(e);
    if (ending === undefined) {
      await tellState($, mod, work, "done");
      await tellMainLoop($, e.text, "a worker's handover note");
    } else {
      await tellEnding($, mod, work, ending);
    }
    return { consumed: "spot took the worker's report for the page and the session" };
  });

  // In a new process, `claude --resume` of a session that ran the server starts it again. A /clear,
  // a compaction, or a /resume in this process leaves the server running, and the conversation's
  // context then stands otherwise. A compaction leaves the main loop Claude Code's summary of what
  // it was told, as the review told again would fill the conversation again at once.
  on("classic.SessionStart", ($, e, next) => {
    if (e.source === "compact") {
      void refresh($, mod);
      return next(e);
    }
    if (mod.server.running?.socket !== undefined) {
      void tellReview($, mod);
      void refresh($, mod);
      return next(e);
    }
    mod.isReviewOwed = true;
    if (e.source === "resume") void resume($, mod.server, e.session_id, aroundServer($, mod));
    return next(e);
  });

  on("session.end", async ($, e, next) => {
    // A /clear or a /resume goes on in this process, with the server; else the process ends, and
    // the server with it.
    if (e.reason !== "clear" && e.reason !== "resume") {
      // The session ends whatever happens; `claude --resume` then leaves the start to /spot:up.
      await keep($, mod.server, e.resume.id).catch(() => undefined);
    }
    return next(e);
  });
};
