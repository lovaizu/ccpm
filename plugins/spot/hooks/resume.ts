// What the mod keeps, in its store, of the server that ran as a session ended, so that `claude
// --resume` of that session starts it again on the same address and port with the same token, and
// the page left open at its address links to it again.
import type { EngineInterface } from "claude-code";
import { isObject } from "../server/message";

/**
 * Where a server listened, and its token, as the mod gives them to it in its environment: an empty
 * port where the server picks one.
 */
export type Served = { token: string; address: string; port: string };

// One key for each session, as several sessions may end with a server each.
function keyOf(sessionId: string): string {
  return `served:${sessionId}`;
}

/** Keeps `served`, the server that ran as the session `sessionId` ended, for its resumption. */
export async function keepServed(
  $: EngineInterface,
  sessionId: string,
  served: Served,
): Promise<void> {
  await $.store.set(keyOf(sessionId), served);
}

/**
 * Gives the server that ran as the session `sessionId` ended, and keeps it no longer, or undefined
 * where none ran then. Throws Error, saying so, where what's kept isn't one.
 */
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
