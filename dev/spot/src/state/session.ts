// Which part of the page holds what each event of the session tells.
import { createSignal } from "solid-js";
import * as v from "valibot";
import { events, fieldOf, readAnswer } from "../api/server";
import { t } from "../i18n/language";
import { abandon, ask, link, open, settle, takePart } from "./commands";
import { drop, put, setAll, threadOf, threadsOf } from "./feedback";
import { markChanged } from "./files";
import { showError } from "./notices";
import { keepPreferencesAgain, preferencesOf, restorePreferences } from "./preferences";
import { keepViewAgain, restoreView, viewOf } from "./view";

// From the contract, so that the page holds to the same forms and the same check of the session as
// the server and the mod.
import type { EventName, Ready, ServerEvents } from "../../../../plugins/spot/contract/events";
import { readByServer } from "../../../../plugins/spot/contract/message";
import { sessionOf, type Session } from "../../../../plugins/spot/contract/session";

const [session, setSession] = createSignal<Session>();
const [version, setVersion] = createSignal<string>();

export { session, version };

const RETRY_MS = 2000;

// Tells the user once, as the link ends, and not again at each try that fails after.
function lose(message: string): void {
  if (link() === "lost") return;
  abandon(message);
  showError(new Error(message));
}

function readSession(value: unknown): Session {
  return readByServer(sessionOf, value, (why) => t("notice.badSession", why));
}

function fieldIn(data: unknown, field: string, event: EventName): unknown {
  return fieldOf(data, field, t("notice.notEvent", event));
}

function textIn(data: unknown, field: string, event: EventName): string {
  return readAnswer(v.string(t("notice.notEventText", event, field)), fieldIn(data, field, event));
}

function readyOf(data: unknown): Ready {
  return {
    view: viewOf(fieldIn(data, "view", "ready")),
    preferences: preferencesOf(fieldIn(data, "preferences", "ready")),
    threads: threadsOf(fieldIn(data, "threads", "ready")),
    session: readSession(fieldIn(data, "session", "ready")),
    version: textIn(data, "version", "ready"),
  };
}

// The server's record of the view and the preferences lacks each change that the user made while
// the link was down, so the page reads it as it first links alone, and sends its own after. Where
// the user stands comes before the threads, so that the threads forget the messages seen of threads
// now gone.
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

type Handler<E extends EventName> = {
  read: (data: unknown) => ServerEvents[E];
  take: (data: ServerEvents[E]) => void;
};

const HANDLERS: { [E in EventName]: Handler<E> } = {
  ready: { read: readyOf, take: start },
  session: { read: readSession, take: (each) => setSession(each) },
  thread: { read: threadOf, take: put },
  resolved: {
    read: (data) => ({ id: textIn(data, "id", "resolved") }),
    take: ({ id }) => drop(id),
  },
  part: {
    read: (data) => ({ id: textIn(data, "id", "part"), part: fieldIn(data, "part", "part") }),
    take: ({ id, part }) => takePart(id, part),
  },
  result: {
    read: (data) => ({
      id: textIn(data, "id", "result"),
      result: fieldIn(data, "result", "result"),
    }),
    take: ({ id, result }) => settle(id, result),
  },
  changed: {
    read: (data) => ({ path: textIn(data, "path", "changed") }),
    take: ({ path }) => markChanged(path),
  },
};

function isEventName(name: string): name is EventName {
  return Object.hasOwn(HANDLERS, name);
}

function hand<E extends EventName>(event: E, data: unknown): void {
  const handler: Handler<E> = HANDLERS[event];
  handler.take(handler.read(data));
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

export async function upkeep(command: "compact" | "clear"): Promise<void> {
  await ask(command, {});
}

export function connect(): () => void {
  const stop = new AbortController();
  void follow(stop.signal);
  return () => stop.abort();
}
