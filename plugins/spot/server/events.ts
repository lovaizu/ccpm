// The page imports these too, so that the type check holds the server and the page to one list of
// events.
import type { Preferences } from "./preferences";
import type { Session } from "./session";
import type { Thread } from "./thread";
import type { View } from "./view";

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
