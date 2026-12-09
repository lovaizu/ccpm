// What the page knows of the Claude Code session that spot serves, by the stream of the server's
// events: whether its link to the session stands, made again once it ends, and what each event
// brings.
import { createSignal } from "solid-js";
import { events } from "../api/server";
import { t } from "../i18n/language";
import { abandon, ask, open, settle } from "./commands";
import { drop, put, setAll } from "./feedback";
import { markChanged } from "./files";
import { showError } from "./notices";
import { restorePreferences } from "./preferences";
import { restoreView } from "./view";

// The session's form and its check, which spot's server and mod take too.
import { WrongMessage } from "../../../../plugins/spot/server/message";
import { sessionOf, type Session } from "../../../../plugins/spot/server/session";

/** The link to the session: being made, standing, or ended. */
type Link = "connecting" | "open" | "lost";

const [link, setLink] = createSignal<Link>("connecting");
const [session, setSession] = createSignal<Session>();
const [version, setVersion] = createSignal<string>();

// How long the page waits before it tries the link again, once it has ended.
const RETRY_MS = 2000;

// Tells the user once, as the link ends, and not again at each try that fails after.
function lose(message: string): void {
  if (link() === "lost") return;
  setLink("lost");
  abandon(message);
  showError(new Error(message));
}

function readSession(value: unknown): Session {
  try {
    return sessionOf(value);
  } catch (error) {
    /* istanbul ignore if -- sessionOf() throws WrongMessage alone */
    if (!(error instanceof WrongMessage)) throw error;
    throw new Error(t("notice.badSession", error.message));
  }
}

function fieldOf(data: unknown, field: string, event: string): string {
  const value = (data as Record<string, unknown> | null)?.[field];
  if (typeof value !== "string") throw new Error(t("notice.noField", event, field));
  return value;
}

function hear(event: string, data: unknown): void {
  if (event === "ready") {
    const kept = data as {
      threads?: unknown;
      view?: unknown;
      preferences?: unknown;
      session?: unknown;
      version?: unknown;
    } | null;
    // Where the user stands first, as the threads forget the answers seen of threads now gone.
    restoreView(kept?.view);
    restorePreferences(kept?.preferences);
    setAll(kept?.threads);
    setSession(readSession(kept?.session));
    if (typeof kept?.version === "string") setVersion(kept.version);
    setLink("open");
    open();
  }
  if (event === "session") setSession(readSession(data));
  if (event === "thread") put(data);
  if (event === "resolved") drop(fieldOf(data, "id", event));
  if (event === "result") settle(fieldOf(data, "id", event), (data as { result?: unknown }).result);
  if (event === "changed") markChanged(fieldOf(data, "path", event));
}

// Follows the stream once, until it ends. Gives whether to try again: false where the page has no
// token, the server refuses it or sends an event that the page can't read, or `signal` aborted.
async function followOnce(signal: AbortSignal): Promise<boolean> {
  try {
    for await (const { event, data } of events(signal)) hear(event, data);
  } catch (error) {
    if (signal.aborted) return false;
    /* istanbul ignore if -- events() and hear() throw Error alone */
    if (!(error instanceof Error)) throw error;
    // fetch throws a TypeError where it can't reach the server, or once the server has ended, which
    // may run again. Any other error, such as a missing or refused token, or an event that the page
    // can't read, comes again at each try.
    if (!(error instanceof TypeError)) {
      lose(error.message);
      return false;
    }
  }
  lose(t("notice.lost", t("notice.reopen")));
  return true;
}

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

/** Gives spot's version, as its server tells it, or undefined until the stream stands. */
export { version };

/**
 * Has Claude Code run `/compact` or `/clear` in the session, as the user would type it, once the
 * session is idle, and resolves once it has run. Throws what `ask()` of commands.ts throws.
 */
export async function upkeep(command: "compact" | "clear"): Promise<void> {
  await ask(command, {});
}

/**
 * Opens the stream of the server's events, keeping `link()` and `session()` up to date and handing
 * each event to the state that takes it, and notifies the user, with what to do, where the address
 * has no token, the server refuses it, an event can't be read, or the link ends. Once the link ends,
 * opens the stream again every 2 seconds, until the server takes it, refuses it, or sends an event
 * that the page can't read. Gives the function that closes the stream.
 */
export function connect(): () => void {
  const stop = new AbortController();
  void follow(stop.signal);
  return () => stop.abort();
}
