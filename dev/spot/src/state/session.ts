// Which state takes each event of the server's stream, and what the page knows of the Claude Code
// session that spot serves by it.
import { createSignal } from "solid-js";
import { events } from "../api/server";
import { t } from "../i18n/language";
import { abandon, ask, link, open, settle } from "./commands";
import { drop, put, setAll, threadOf, threadsOf } from "./feedback";
import { markChanged } from "./files";
import { showError } from "./notices";
import { keepPreferencesAgain, preferencesOf, restorePreferences } from "./preferences";
import { keepViewAgain, restoreView, viewOf } from "./view";

// The forms that the server sends, and the session's check, which spot's server and mod take too.
import type { EventName, Ready, ServerEvents } from "../../../../plugins/spot/server/events";
import { WrongMessage } from "../../../../plugins/spot/server/message";
import { sessionOf, type Session } from "../../../../plugins/spot/server/session";

const [session, setSession] = createSignal<Session>();
const [version, setVersion] = createSignal<string>();

const RETRY_MS = 2000;

// Tells the user once, as the link ends, and not again at each try that fails after.
function lose(message: string): void {
  if (link() === "lost") return;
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

function fieldOf(data: unknown, field: string, event: EventName): string {
  const value = (data as Record<string, unknown> | null)?.[field];
  if (typeof value !== "string") throw new Error(t("notice.noField", event, field));
  return value;
}

// In the order that the page reads them, where the user stands first, so that the threads forget
// the answers seen of threads now gone.
function readyOf(data: unknown): Ready {
  const ready = data as Partial<Record<keyof Ready, unknown>> | null;
  return {
    view: viewOf(ready?.view),
    preferences: preferencesOf(ready?.preferences),
    threads: threadsOf(ready?.threads),
    session: readSession(ready?.session),
    version: fieldOf(data, "version", "ready"),
  };
}

// The server's record of the view and the preferences lacks each change that the user made while
// the link was down, so the page reads it as it first links alone, and sends its own after.
function start({ view, preferences, threads, session, version }: Ready): void {
  if (link() === "connecting") {
    restoreView(view);
    restorePreferences(preferences);
  } else {
    keepViewAgain();
    keepPreferencesAgain();
  }
  setAll(threads);
  setSession(session);
  setVersion(version);
  open();
}

/** Each event read into the form that the server's list gives, and handed to the state of it. */
type Line<E extends EventName> = {
  read: (data: unknown) => ServerEvents[E];
  take: (data: ServerEvents[E]) => void;
};

const LINES: { [E in EventName]: Line<E> } = {
  ready: { read: readyOf, take: start },
  session: { read: readSession, take: (each) => setSession(each) },
  thread: { read: threadOf, take: put },
  resolved: {
    read: (data) => ({ id: fieldOf(data, "id", "resolved") }),
    take: ({ id }) => drop(id),
  },
  result: {
    read: (data) => ({
      id: fieldOf(data, "id", "result"),
      result: (data as { result?: unknown } | null)?.result,
    }),
    take: ({ id, result }) => settle(id, result),
  },
  changed: {
    read: (data) => ({ path: fieldOf(data, "path", "changed") }),
    take: ({ path }) => markChanged(path),
  },
};

function isEventName(name: string): name is EventName {
  return Object.hasOwn(LINES, name);
}

function hand<E extends EventName>(event: E, data: unknown): void {
  const line: Line<E> = LINES[event];
  line.take(line.read(data));
}

function hear(event: string, data: unknown): void {
  if (!isEventName(event)) throw new Error(t("notice.unknownEvent", event));
  hand(event, data);
}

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

export { session };

export { version };

export async function upkeep(command: "compact" | "clear"): Promise<void> {
  await ask(command, {});
}

export function connect(): () => void {
  const stop = new AbortController();
  void follow(stop.signal);
  return () => stop.abort();
}
