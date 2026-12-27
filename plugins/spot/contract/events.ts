// Which events the server tells, and what each holds.
import * as v from "../packages/valibot.js";
import { JsonObject, parsed, Text } from "./message";
import { preferencesOf, type Preferences } from "./preferences";
import { sessionOf, type Session } from "./session";
import { threadOf, threadsOf, type Thread } from "./thread";
import { viewOf, type View } from "./view";

export type Ready = {
  threads: Thread[];
  view: View;
  preferences: Preferences;
  session: Session;
  version: string;
};

export type ServerEvents = {
  ready: Ready;
  session: Session;
  thread: Thread;
  resolved: { id: string };
  part: { id: string; part?: unknown };
  result: { id: string; result?: unknown };
  changed: { path: string };
};

export type EventName = keyof ServerEvents;

const held = (event: EventName) =>
  `a "${event}" event must hold the data that spot's server tells with it`;

const READY = held("ready");

const Ready = JsonObject(
  {
    threads: v.unknown(),
    view: v.unknown(),
    preferences: v.unknown(),
    session: v.unknown(),
    version: v.string(READY),
  },
  READY,
);

function readyOf(data: unknown): Ready {
  const ready = parsed(Ready, data);
  return {
    threads: threadsOf(ready.threads),
    view: viewOf(ready.view),
    preferences: preferencesOf(ready.preferences),
    session: sessionOf(ready.session),
    version: ready.version,
  };
}

const RESOLVED = held("resolved");
const PART = held("part");
const RESULT = held("result");
const CHANGED = held("changed");

const Resolved = JsonObject({ id: Text(RESOLVED) }, RESOLVED);
const Part = JsonObject({ id: Text(PART), part: v.optional(v.unknown()) }, PART);
const Result = JsonObject({ id: Text(RESULT), result: v.optional(v.unknown()) }, RESULT);
const Changed = JsonObject({ path: Text(CHANGED) }, CHANGED);

const READERS: { [E in EventName]: (data: unknown) => ServerEvents[E] } = {
  ready: readyOf,
  session: sessionOf,
  thread: threadOf,
  resolved: (data) => parsed(Resolved, data),
  part: (data) => parsed(Part, data),
  result: (data) => parsed(Result, data),
  changed: (data) => parsed(Changed, data),
};

export function isEventName(name: string): name is EventName {
  return Object.hasOwn(READERS, name);
}

export function eventDataOf<E extends EventName>(event: E, data: unknown): ServerEvents[E] {
  return READERS[event](data);
}
