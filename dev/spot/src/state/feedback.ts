// What the page knows of the threads of feedback, as spot's server keeps them across its runs, and
// what the user does to them.
import { createStore, reconcile } from "solid-js";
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

// In the order that the server keeps them.
const [threads, setThreads] = createStore<Thread[]>([]);

// Matched by id, so that a message the server tells again keeps the element that shows it, as the
// user's selection and a drawn image or diagram in it stay. A permission card's id is its request.
function keyOf(item: { id?: string; request?: string }): string | undefined {
  return item.id ?? item.request;
}

export function threadOf(value: unknown): Thread {
  if (!isThread(value)) {
    throw new Error(t("notice.badThread"));
  }
  return value;
}

export function threadsOf(list: unknown): Thread[] {
  if (!Array.isArray(list)) throw new Error(t("notice.noThreads"));
  return list.map(threadOf);
}

// Each a copy of the store's own, as Solid's reconcile takes an object that it took before as one
// that didn't change, though the store has changed since.
export function setAll(all: Thread[]): void {
  keepOnly(all.flatMap((thread) => messagesOf(thread).map((message) => message.id)));
  setThreads(reconcile(structuredClone(all), keyOf));
}

export function put(told: Thread): void {
  const thread = structuredClone(told);
  setThreads((draft) => {
    const held = draft.find((each) => each.id === thread.id);
    if (held === undefined) draft.push(thread);
    else reconcile(thread, keyOf)(held);
  });
}

export function drop(id: string): void {
  setThreads((draft) => {
    const at = draft.findIndex((thread) => thread.id === id);
    if (at !== -1) draft.splice(at, 1);
  });
}

function threadsOnFiles(onDiff: boolean): Array<Thread & { path: string }> {
  return threads.filter(
    (thread): thread is Thread & { path: string } =>
      thread.path !== undefined && (thread.diff === true) === onDiff,
  );
}

export function threadsOn(path: string | undefined, onDiff: boolean): Thread[] {
  return path === undefined
    ? threads.filter((thread) => thread.path === undefined)
    : threadsOnFiles(onDiff).filter((thread) => thread.path === path);
}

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

export async function permit(id: string, request: string, decision: Decision): Promise<void> {
  await answerPermission(id, request, decision);
}

export async function stop(id: string): Promise<void> {
  await stopThread(id);
}

export async function resolve(id: string): Promise<void> {
  await resolveThread(id);
}

export async function resolveAll(ids: string[]): Promise<void> {
  const results = await Promise.allSettled(ids.map((id) => resolveThread(id)));
  const failed = results.filter((result) => result.status === "rejected");
  const first = failed[0];
  if (first === undefined) return;
  /* istanbul ignore if -- resolveThread() throws Error alone */
  if (!(first.reason instanceof Error)) throw first.reason;
  throw new Error(t("notice.stay", failed.length, ids.length, first.reason.message));
}
