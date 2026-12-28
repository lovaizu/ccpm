import type { EngineInterface } from "claude-code";
import type { Decision } from "../contract/thread";
import { serverClient, Unreached, whyOf } from "./infra/serverClient";
import type { Call, Mod } from "./state";
import { tellPageIfServing } from "./telling";

const DENIED = "The user denied this on spot's page.";

export function inputOf(e: {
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

export async function watchingCall<Ran>(
  mod: Mod,
  call: Omit<Call, "settled">,
  run: () => Ran,
): Promise<Awaited<Ran>> {
  let settle = /* istanbul ignore next -- the promise replaces it at once */ () => {};
  const settled = new Promise<void>((resolve) => {
    settle = resolve;
  });
  const running: Call = { ...call, settled };
  mod.runningWorkerCalls.add(running);
  try {
    return await run();
  } finally {
    mod.runningWorkerCalls.delete(running);
    settle();
  }
}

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

export async function answerFromCard(
  $: EngineInterface,
  mod: Mod,
  asking: { agentId: string | undefined; tool: string; input: unknown },
) {
  const call = [...mod.runningWorkerCalls].find(
    (each) =>
      each.agentId === asking.agentId &&
      each.tool === asking.tool &&
      sameInput(each.input, asking.input),
  );
  const socket = mod.server.running?.socket;
  if (call === undefined || socket === undefined) return undefined;
  const decision = await decisionOnCard($, mod, socket, call);
  if (decision === undefined) return undefined;
  return decision === "allow"
    ? ({ behavior: "allow" } as const)
    : ({ behavior: "deny", message: DENIED } as const);
}

export function tellEndedPermissions($: EngineInterface, mod: Mod): void {
  for (const ended of mod.permissionsEnded.splice(0)) {
    const told = { to: "/permission-ends", ...ended } as const;
    void tellPageIfServing($, mod, told, "how a permission request ended");
  }
}
