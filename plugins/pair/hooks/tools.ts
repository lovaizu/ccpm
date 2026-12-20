// The tools of bell that the orchestrator calls, and what each call does.
import type { ToolCallInput, ToolCallResult } from "claude-code";
import type { Handover } from "./handover";
import type { Hold } from "./hold";
import type { Engine } from "./kinds";
import type { Scripts } from "./scripts";

// The longest that /pair:dn waits for the notices that the stops make before it leaves them open for
// the next conversation.
export const STOP_WAIT_MS = 60_000;
// How often the stop looks again: a notice settles in seconds, and each look runs a script.
const LOOK_MS = 1000;

const NO_INPUT = { type: "object", properties: {}, additionalProperties: false };

export async function registerTools($: Engine): Promise<void> {
  await $.tool.register({
    name: "end_turn",
    description:
      "Ends this turn, once pair's orchestrator has nothing more to do in it. Call it as pair's orchestrator steps say.",
    inputSchema: NO_INPUT,
    isDeferred: false,
  });
  await $.tool.register({
    name: "not_answer",
    description:
      "Says that the user's last send isn't the answer to the point that is open, so that the turn may end after the model answers the user.",
    inputSchema: NO_INPUT,
    isDeferred: false,
  });
  await $.tool.register({
    name: "stop",
    description:
      "Stops pair's wait and CI watch for /pair:dn, once the sessions of the pieces are stopped, after the notices that the stops made are settled.",
    inputSchema: NO_INPUT,
    isDeferred: false,
  });
}

export async function endTurn(_call: ToolCallInput, hold: Hold): Promise<ToolCallResult> {
  const may = await hold.mayEnd();
  return may.mayEnd ? { result: "The turn ends.", isEnd: true } : { result: may.why };
}

export async function notAnswer(_call: ToolCallInput, hold: Hold): Promise<ToolCallResult> {
  await hold.notAnswer();
  return { result: "Noted: the point stays open. Answer the user now." };
}

export type Stopping = {
  handover: Handover;
  scripts: Pick<Scripts, "open" | "agentStop">;
  stopRunning: () => Promise<void>;
};

export async function stop(
  $: Engine,
  _call: ToolCallInput,
  stopping: Stopping,
): Promise<ToolCallResult> {
  const { handover, scripts } = stopping;
  const until = (await $.clock.now()) + STOP_WAIT_MS;
  let open = await scripts.open();
  while ((handover.isBusy() || open.length > 0) && (await $.clock.now()) < until) {
    await $.clock.sleep(LOOK_MS);
    open = await scripts.open();
  }
  await stopping.stopRunning();
  const agent = await scripts.agentStop().then(
    () => "",
    (error: unknown) =>
      ` The notice agent's session could not be stopped, and the next conversation wakes it: ${error instanceof Error ? error.message : String(error)}`,
  );
  const left =
    open.length === 0
      ? "No notice was left open."
      : `${open.length} notice(s) were left open for the next conversation.`;
  return { result: `bell stopped. ${left}${agent}` };
}
