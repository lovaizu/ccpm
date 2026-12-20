// Which sends of a session that pair started bell refuses: the model's own to anything but an agent of the session itself.
import type { SessionSendInput, SessionSendResult } from "claude-code";
import type { Engine } from "./kinds";

// The variable that pair's `--settings` sets in each session it starts (sessions/isolation.py), as
// bell has no other way to tell such a session from the user's own.
export const PAIR_SESSION = "PAIR_SESSION";

const NOT_TO_CONVERSATION =
  "pair: this session can't message another session, as the user's conversation holds only their exchange with pair. Ask the user by ending your turn with the question, and message only the agents that this session started.";

async function isPairStarted($: Engine): Promise<boolean> {
  const env: unknown = await $.settings.read({ key: "env" });
  return typeof env === "object" && env !== null && Reflect.get(env, PAIR_SESSION) === "1";
}

export async function refusedSend(
  $: Engine,
  send: SessionSendInput,
): Promise<SessionSendResult | undefined> {
  if (send.origin.kind !== "model" || !(await isPairStarted($))) return undefined;
  const agents = await $.agent.list();
  if (agents.some((agent) => agent.id === send.to || agent.name === send.to)) return undefined;
  return { isDelivered: false, reason: NOT_TO_CONVERSATION };
}
