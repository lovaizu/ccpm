// What a Feature is given of the threads, and what it works out of one.
import type {
  Decision,
  Message,
  Place,
  State,
  Thread,
} from "../../../../../plugins/spot/contract/thread";
import type { FileLinks } from "../../elements/Markdown";
import type { ReadImage } from "../../elements/FileImage";
import type { Pick } from "./choices";

export type KeyAction = "send" | "newline";

type Sent = { id: string; taken: Promise<void> };

export type Picks = Pick[];

export type DraftPlace =
  | { comment: { path?: string; onDiff: boolean } }
  | { reply: { thread: string } }
  | { card: { message: string } };

export type Draft = {
  text: () => string;
  write(text: string): void;
  picks: () => Picks;
  pick(picks: Picks): void;
  clear(): void;
};

export type Feedback = {
  on(path: string | undefined, onDiff: boolean): Thread[];
  comment(place: Place, text: string): Promise<Sent>;
  reply(thread: string, text: string): Promise<Sent>;
  sendAgain(exchange: string): Promise<Sent>;
  permit(id: string, request: string, decision: Decision): Promise<void>;
  stop(thread: string): Promise<void>;
  resolve(threads: string[]): Promise<void>;
  isSeen(message: string): boolean;
  see(messages: string[]): void;
  draft(place: DraftPlace): Draft;
  links: FileLinks;
  image: ReadImage;
  actionOf(event: KeyboardEvent): KeyAction | undefined;
  keysShown(): Record<KeyAction, string[]>;
};

export function threadsOn(
  threads: readonly Thread[],
  path: string | undefined,
  onDiff: boolean,
): Thread[] {
  return threads.filter(
    (thread) => thread.path === path && (path === undefined || (thread.diff === true) === onDiff),
  );
}

export function messagesOf(thread: Thread): Message[] {
  return thread.exchanges.flatMap((exchange) => exchange.messages ?? []);
}

export function stateOfThread(thread: Thread): State {
  const states = thread.exchanges.map((exchange) => exchange.state);
  if (states.includes("doing")) return "doing";
  return states.includes("waiting") ? "waiting" : "done";
}

export function hasUnseenMessage(thread: Thread, isSeen: Feedback["isSeen"]): boolean {
  return messagesOf(thread).some((message) => !isSeen(message.id));
}

function onFiles(threads: readonly Thread[], onDiff: boolean): Array<Thread & { path: string }> {
  return threads.filter(
    (thread): thread is Thread & { path: string } =>
      thread.path !== undefined && (thread.diff === true) === onDiff,
  );
}

export function countsByPath(
  threads: readonly Thread[],
  onDiff: boolean,
): ReadonlyMap<string, number> {
  const counts = new Map<string, number>();
  for (const { path } of onFiles(threads, onDiff)) counts.set(path, (counts.get(path) ?? 0) + 1);
  return counts;
}

export function pathsWithUnseenMessage(
  threads: readonly Thread[],
  onDiff: boolean,
  isSeen: Feedback["isSeen"],
): ReadonlySet<string> {
  return new Set(
    onFiles(threads, onDiff)
      .filter((thread) => hasUnseenMessage(thread, isSeen))
      .map(({ path }) => path),
  );
}
