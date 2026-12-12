// The events that the server sends the page on its stream, each name with the form of its data. The
// page imports it too, so that the type check holds both sides to one list.
import type { Preferences } from "./preferences";
import type { Session } from "./session";
import type { Thread } from "./thread";
import type { View } from "./work";

/** What the page starts from, each time that it follows the stream. */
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
  result: { id: string; result: unknown };
  changed: { path: string };
};

export type EventName = keyof ServerEvents;
