// What the mod keeps of the server that ran as a session ended, so that `claude --resume` of that
// session starts it again as it was, and the page left open links to it again.
import type { EngineInterface } from "claude-code";
import { isObject } from "../server/message";

export type Served = { token: string; address: string; port: string };

// One key for each session, as several sessions may end with a server each.
function keyOf(sessionId: string): string {
  return `served:${sessionId}`;
}

export async function keepServed(
  $: EngineInterface,
  sessionId: string,
  served: Served,
): Promise<void> {
  await $.store.set(keyOf(sessionId), served);
}

export async function takeServed(
  $: EngineInterface,
  sessionId: string,
): Promise<Served | undefined> {
  const key = keyOf(sessionId);
  const kept = await $.store.get(key);
  if (kept === undefined) return undefined;
  await $.store.delete(key);
  if (
    !isObject(kept) ||
    typeof kept.token !== "string" ||
    typeof kept.address !== "string" ||
    typeof kept.port !== "string"
  ) {
    throw new Error(
      "what spot kept of its server for this session isn't a token, an address and a port",
    );
  }
  return { token: kept.token, address: kept.address, port: kept.port };
}
