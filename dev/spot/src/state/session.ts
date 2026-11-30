// What the page knows of the Claude Code session that spot serves: whether its link to the session
// stands, made again once it ends, as the stream of the server's events says, which also brings
// what the server kept, the session as the header shows it, each command's result, each change to a
// file, and the threads of feedback with each change to them.
import { toast } from "@ui-sdk/solid/toast";
import { createSignal } from "solid-js";
import { events, isObject, Refused } from "../api/server";
import { MissingToken } from "../api/token";
import { abandon, ask, open, settle } from "./commands";
import { drop, put, setAll } from "./feedback";
import { markChanged } from "./files";
import { restorePreferences } from "./preferences";
import { restoreView } from "./view";

// The session as spot's server tells it, the server's type alone, as it holds the one form of it.
import type { Session } from "../../../../plugins/spot/server/session";

/** The link to the session: being made, standing, or ended. */
type Link = "connecting" | "open" | "lost";

const [link, setLink] = createSignal<Link>("connecting");
const [session, setSession] = createSignal<Session>();

// How long the page waits before it tries the link again, once it has ended.
const RETRY_MS = 2000;

const LOST =
  "spot: the link to Claude Code ended. The page links again by itself once spot's server runs again, as when you resume the session by claude --resume, or run /spot:up in Claude Code and open the address it gives.";

// Tells the user once, as the link ends, and not again at each try that fails after.
function lose(message: string): void {
  if (link() === "lost") return;
  setLink("lost");
  abandon(message);
  toast.error(message);
}

const STATES: readonly unknown[] = ["open", "closed", "merged"];

// The session, as spot's server/session.ts checks it before it tells it.
function sessionOf(value: unknown): Session {
  const { pullRequest, branch, context } = isObject(value) ? value : {};
  if (
    !isObject(value) ||
    typeof value.isBusy !== "boolean" ||
    (branch !== undefined && typeof branch !== "string") ||
    (context !== undefined && typeof context !== "number") ||
    (pullRequest !== undefined &&
      !(
        isObject(pullRequest) &&
        typeof pullRequest.number === "number" &&
        typeof pullRequest.url === "string" &&
        pullRequest.url.startsWith("https://") &&
        STATES.includes(pullRequest.state)
      ))
  ) {
    throw new Error("spot: the server told of the session in a form that the page can't read");
  }
  return value as Session;
}

// The data of an event, as spot's server/index.ts tells it, with the field that the page reads.
function fieldOf(data: unknown, field: string, event: string): string {
  const value = (data as Record<string, unknown> | null)?.[field];
  if (typeof value !== "string") throw new Error(`spot: the event ${event} holds no "${field}"`);
  return value;
}

function hear(event: string, data: unknown): void {
  if (event === "ready") {
    const kept = data as {
      threads?: unknown;
      view?: unknown;
      preferences?: unknown;
      session?: unknown;
    } | null;
    // Where the user stands first, as the threads forget the answers seen of threads now gone.
    restoreView(kept?.view);
    restorePreferences(kept?.preferences);
    setAll(kept?.threads);
    setSession(sessionOf(kept?.session));
    setLink("open");
    open();
  }
  if (event === "session") setSession(sessionOf(data));
  if (event === "thread") put(data);
  if (event === "resolved") drop(fieldOf(data, "id", event));
  if (event === "result") settle(fieldOf(data, "id", event), (data as { result?: unknown }).result);
  if (event === "changed") markChanged(fieldOf(data, "path", event));
}

// Follows the stream once, until it ends. Gives whether to try again: false where the page has no
// token, the server refuses it, or `signal` aborted.
async function followOnce(signal: AbortSignal): Promise<boolean> {
  try {
    for await (const { event, data } of events(signal)) hear(event, data);
  } catch (error) {
    if (signal.aborted) return false;
    if (error instanceof MissingToken || error instanceof Refused) {
      lose(error.message);
      return false;
    }
    // fetch throws a TypeError where it can't reach the server, or once the server has ended.
    if (!(error instanceof TypeError)) throw error;
  }
  lose(LOST);
  return true;
}

// Resolves once `ms` have passed or `signal` aborted.
function pause(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(timer), resolve()), { once: true });
  });
}

// The server that ran the session may come back with the same token, as when the session resumes.
async function follow(signal: AbortSignal): Promise<void> {
  while (await followOnce(signal)) {
    await pause(RETRY_MS, signal);
    if (signal.aborted) return;
  }
}

/** Gives the link to the session as it stands now. */
export { link };

/**
 * Gives the session as the server last told it, tracked, or undefined before the link first
 * stands.
 */
export { session };

/**
 * Has Claude Code run `/compact` or `/clear` in the session, as the user would type it, once the
 * session is idle, and resolves once it has run. Throws what `ask()` of commands.ts throws.
 */
export async function upkeep(command: "compact" | "clear"): Promise<void> {
  await ask(command, {});
}

/**
 * Opens the stream of the server's events, keeping `link()` and `session()` up to date, handing
 * where the user stands to view.ts, their preferences to preferences.ts, each command's result to
 * commands.ts, each change to a file to files.ts and each thread to feedback.ts, and notifying the
 * user, with what to do, where the address has no token, the server refuses it, or the link ends.
 * Once the link ends, opens the stream again every 2 seconds, until the server takes it or refuses
 * the token. Gives the function that closes the stream.
 */
export function connect(): () => void {
  const stop = new AbortController();
  void follow(stop.signal);
  return () => stop.abort();
}
