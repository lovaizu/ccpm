import type { AgentReportInput, EngineInterface } from "claude-code";
import { WrongMessage } from "../contract/message";
import type { Ending, Said } from "../contract/thread";
import {
  type Asked,
  messageTold,
  placeNamed,
  saidOf,
  talkOf,
  withNews,
  withReview,
} from "./domain/prompts";
import { serverClient, whyOf } from "./infra/serverClient";
import { tellMainLoop } from "./session";
import type { Mod } from "./state";
import { reviewFrom, tellEnding, tellState, tellThreads } from "./telling";

const WORKER = "spot:worker";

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
    description: `spot's comment on ${placeNamed(work.path)}`,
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

export async function takeWork(
  $: EngineInterface,
  mod: Mod,
  work: Asked,
): Promise<{ taken: true }> {
  const isFirst = mod.workers.take(work);
  await tellMainLoop($, work.told, "a comment or reply of the page");
  if (isFirst) void startWork($, mod, work);
  return { taken: true };
}

export function stopWork($: EngineInterface, mod: Mod, ids: string[]): void {
  for (const agentId of mod.workers.agentsOn(ids)) stopWorker($, agentId);
  for (const work of mod.workers.drop(ids)) void tellEnding($, mod, work, { stopped: true });
}

export async function writeToThread(
  $: EngineInterface,
  mod: Mod,
  agentId: string | undefined,
  input: Record<string, unknown>,
): Promise<{ result: string } | { deny: string }> {
  const work = mod.workers.workOf(agentId);
  if (work === undefined) {
    return { deny: "spot: only a worker that spot started on a comment writes to a thread." };
  }
  let said: Said;
  try {
    said = saidOf(input);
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
}

function endingOf(e: AgentReportInput): Ending | undefined {
  if (e.status === "stopped") return { stopped: true };
  if (e.status === "failed") return { failed: "spot: the worker that worked on it failed." };
  return undefined;
}

function startOnceReportReturns($: EngineInterface, mod: Mod, work: Asked): void {
  $.clock.after(0, () => void startWork($, mod, work));
}

export async function takeReport(
  $: EngineInterface,
  mod: Mod,
  work: Asked,
  report: AgentReportInput,
): Promise<{ consumed: string }> {
  const following = mod.workers.end(work);
  if (following !== undefined) startOnceReportReturns($, mod, following);
  const ending = endingOf(report);
  if (ending === undefined) {
    await tellState($, mod, work, "done");
    await tellMainLoop($, report.text, "a worker's handover note");
  } else {
    await tellEnding($, mod, work, ending);
  }
  return { consumed: "spot took the worker's report for the page and the session" };
}
