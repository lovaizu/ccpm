// What the page knows of the threads of feedback, as spot's server keeps them across its runs, and
// what the user does to them.
import { createStore } from "solid-js";
import { answerPermission, resolveThread, stopThread } from "../api/server";
import { t } from "../i18n/language";
import { ask } from "./commands";
import { isSeen, keepOnly, see } from "./seen";

// A thread's form and its check, which spot's server takes too.
import {
  isThread,
  isUnfinished,
  isWorking,
  type Thread,
} from "../../../../plugins/spot/server/thread";

export { isUnfinished, isWorking, type Thread };

/** The lines a comment is on, as server/thread.ts's Lines. */
export type LineRange = NonNullable<Thread["lines"]>;

export type Exchange = Thread["exchanges"][number];

export type State = Exchange["state"];

export type Message = NonNullable<Exchange["messages"]>[number];

export type Question = Extract<Message, { questions: unknown }>["questions"][number];

export type Permission = NonNullable<Exchange["permissions"]>[number];

export type Decision = NonNullable<Permission["decision"]>;

const [threads, setThreads] = createStore<Record<string, Thread>>({});

function threadOf(value: unknown): Thread {
  if (!isThread(value)) {
    throw new Error(t("notice.badThread"));
  }
  return value;
}

export function setAll(list: unknown): void {
  if (!Array.isArray(list)) throw new Error(t("notice.noThreads"));
  const read = list.map(threadOf);
  keepOnly(read.flatMap((thread) => messagesOf(thread).map((message) => message.id)));
  setThreads((draft) => {
    for (const id of Object.keys(draft)) delete draft[id];
    for (const thread of read) draft[thread.id] = thread;
  });
}

/** Takes the thread that the server told was opened or changed. Throws Error where it isn't one. */
export function put(value: unknown): void {
  const thread = threadOf(value);
  setThreads((draft) => {
    draft[thread.id] = thread;
  });
}

/** Takes the thread `id` off the page, as the server told that it was resolved. */
export function drop(id: string): void {
  setThreads((draft) => {
    delete draft[id];
  });
}

function threadsOnFiles(onDiff: boolean): Array<Thread & { path: string }> {
  return Object.values(threads).filter(
    (thread): thread is Thread & { path: string } =>
      thread.path !== undefined && (thread.diff === true) === onDiff,
  );
}

/**
 * Gives the threads on the file at `path`, on its pull request's diff where `onDiff` is true, else
 * on the file as it stands, or the questions on no file where `path` is undefined, whatever
 * `onDiff`, in the order they were opened.
 */
export function threadsOn(path: string | undefined, onDiff: boolean): Thread[] {
  return path === undefined
    ? Object.values(threads).filter((thread) => thread.path === undefined)
    : threadsOnFiles(onDiff).filter((thread) => thread.path === path);
}

/**
 * Gives, tracked, how many threads lie on each file that holds one, by the file's path, on its pull
 * request's diff where `onDiff` is true, else on the file as it stands.
 */
export function countsByPath(onDiff: boolean): ReadonlyMap<string, number> {
  const counts = new Map<string, number>();
  for (const { path } of threadsOnFiles(onDiff)) {
    counts.set(path, (counts.get(path) ?? 0) + 1);
  }
  return counts;
}

export function stateOfThread(thread: Thread): State {
  const states = thread.exchanges.map((exchange) => exchange.state);
  if (states.includes("doing")) return "doing";
  return states.includes("waiting") ? "waiting" : "done";
}

function messagesOf(thread: Thread): Message[] {
  return thread.exchanges.flatMap((exchange) => exchange.messages ?? []);
}

export function hasUnseenMessage(thread: Thread): boolean {
  return messagesOf(thread).some((message) => !isSeen(message.id));
}

export function pathsWithUnseenMessage(onDiff: boolean): ReadonlySet<string> {
  return new Set(
    threadsOnFiles(onDiff)
      .filter((thread) => hasUnseenMessage(thread))
      .map(({ path }) => path),
  );
}

export function seeMessages(thread: Thread): void {
  see(messagesOf(thread).map((message) => message.id));
}

/**
 * A comment or reply that the server holds: its id, and whether the session took it, which
 * rejects, with spot's message, where it didn't, and the server has taken it back.
 */
export type Sent = { id: string; taken: Promise<void> };

async function sent(command: string, params: Record<string, unknown>): Promise<Sent> {
  const held = Promise.withResolvers<string>();
  const taken = ask(command, params, held.resolve).then(() => undefined);
  // A command that the server never held rejects before it gets an id.
  taken.catch(held.reject);
  return { id: await held.promise, taken };
}

export async function comment(
  path: string | undefined,
  range: LineRange | undefined,
  text: string,
  onDiff: boolean,
): Promise<Sent> {
  return sent("comment", {
    ...(path !== undefined && { path }),
    ...(onDiff && { diff: true }),
    ...range,
    comment: text,
  });
}

export async function reply(thread: string, text: string): Promise<Sent> {
  return sent("reply", { thread, comment: text });
}

export async function sendAgain(id: string): Promise<Sent> {
  return sent("again", { exchange: id });
}

/**
 * Sends `decision` on the open permission request `request` of the comment or reply `id`. Throws
 * what `answerPermission()` of api/server.ts throws.
 */
export async function permit(id: string, request: string, decision: Decision): Promise<void> {
  await answerPermission(id, request, decision);
}

/** Stops Claude Code's work in the thread `id`. Throws what `stopThread()` of api/server.ts throws. */
export async function stop(id: string): Promise<void> {
  await stopThread(id);
}

/**
 * Takes the thread `id` off the page, its work stopped. Throws what `resolveThread()` of
 * api/server.ts throws.
 */
export async function resolve(id: string): Promise<void> {
  await resolveThread(id);
}

/**
 * Takes each thread of `ids` off the page, all at once. Throws an Error that says how many of them
 * stay, and why the first of those failed, where any of them does, the rest taken off still.
 */
export async function resolveAll(ids: string[]): Promise<void> {
  const results = await Promise.allSettled(ids.map((id) => resolveThread(id)));
  const failed = results.filter((result) => result.status === "rejected");
  const first = failed[0];
  if (first === undefined) return;
  /* istanbul ignore if -- resolveThread() throws Error alone */
  if (!(first.reason instanceof Error)) throw first.reason;
  throw new Error(t("notice.stay", failed.length, ids.length, first.reason.message));
}
