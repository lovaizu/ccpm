// What the page knows of the Claude Code session that spot serves: whether its link to the session
// stands, as the stream of the server's events says, which also brings what the server kept, each
// command's result, each change to a file, and the threads of feedback with each change to them.
import { toast } from "@ui-sdk/solid/toast";
import { createSignal } from "solid-js";
import { events, Refused } from "../api/server";
import { MissingToken, REOPEN } from "../api/token";
import { abandon, open, settle } from "./commands";
import { drop, put, setAll } from "./feedback";
import { markChanged } from "./files";
import { restorePreferences } from "./preferences";
import { restoreView } from "./view";

/** The link to the session: being made, standing, or ended. */
type Link = "connecting" | "open" | "lost";

const [link, setLink] = createSignal<Link>("connecting");

const LOST = `spot: the link to Claude Code ended. ${REOPEN}`;

function lose(message: string): void {
  setLink("lost");
  abandon(message);
  toast.error(message);
}

// The data of an event, as spot's server/index.ts tells it, with the field that the page reads.
function fieldOf(data: unknown, field: string, event: string): string {
  const value = (data as Record<string, unknown> | null)?.[field];
  if (typeof value !== "string") throw new Error(`spot: the event ${event} holds no "${field}"`);
  return value;
}

function hear(event: string, data: unknown): void {
  if (event === "ready") {
    const kept = data as { threads?: unknown; view?: unknown; preferences?: unknown } | null;
    // Where the user stands first, as the threads forget the answers seen of threads now gone.
    restoreView(kept?.view);
    restorePreferences(kept?.preferences);
    setAll(kept?.threads);
    setLink("open");
    open();
  }
  if (event === "thread") put(data);
  if (event === "resolved") drop(fieldOf(data, "id", event));
  if (event === "result") settle(fieldOf(data, "id", event), (data as { result?: unknown }).result);
  if (event === "changed") markChanged(fieldOf(data, "path", event));
}

async function follow(signal: AbortSignal): Promise<void> {
  try {
    for await (const { event, data } of events(signal)) hear(event, data);
    lose(LOST);
  } catch (error) {
    if (signal.aborted) return;
    if (error instanceof MissingToken || error instanceof Refused) return lose(error.message);
    // fetch throws a TypeError where it can't reach the server.
    if (error instanceof TypeError) return lose(LOST);
    throw error;
  }
}

/** Gives the link to the session as it stands now. */
export { link };

/**
 * Opens the stream of the server's events, keeping `link()` up to date, handing where the user
 * stands to view.ts, their preferences to preferences.ts, each command's result to commands.ts,
 * each change to a file to files.ts and each thread to feedback.ts, and
 * notifying the user, with what to do, where the address has no token, the server refuses it, or
 * the link ends. Gives the function that closes the stream.
 */
export function connect(): () => void {
  const stop = new AbortController();
  void follow(stop.signal);
  return () => stop.abort();
}
