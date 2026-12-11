// What the page knows of the threads of feedback, as spot's server keeps them across its runs, and
// how the user opens one, replies in it, answers its cards, stops its work, and resolves it, or all
// on a file at once.
import { createStore } from "solid-js";
import { answerChoice, answerPermission, resolveThread, stopThread } from "../api/server";
import { t } from "../i18n/language";
import { ask } from "./commands";
import { isSeen, keepOnly, see, unsee } from "./seen";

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

const WAITING = new Set<Exchange["progress"]>(["taken", "waiting", "deferred"]);

/** A card of questions to choose, as server/choice.ts's Choice. */
export type Choice = NonNullable<Exchange["choices"]>[number];

export type Question = Choice["questions"][number];

export type Answers = NonNullable<Choice["answers"]>;

/** A card of a permission request, as server/permission.ts's Permission. */
export type Permission = NonNullable<Exchange["permissions"]>[number];

export type Decision = NonNullable<Permission["decision"]>;

const [threads, setThreads] = createStore<Record<string, Thread>>({});

function threadOf(value: unknown): Thread {
  if (!isThread(value)) {
    throw new Error(t("notice.badThread"));
  }
  return value;
}

function answered(thread: Thread): Exchange[] {
  return thread.exchanges.filter((exchange) => exchange.answer !== undefined);
}

function idsOf(exchanges: Exchange[]): string[] {
  return exchanges.map((exchange) => exchange.id);
}

/**
 * Takes `list`, as the server tells it once the page's stream stands, for every thread on the page,
 * and forgets whether the user saw each answer that the list doesn't hold, as of a thread gone or of
 * work that runs again. Throws Error where it isn't a list of threads.
 */
export function setAll(list: unknown): void {
  if (!Array.isArray(list)) throw new Error(t("notice.noThreads"));
  const read = list.map(threadOf);
  keepOnly(read.flatMap((thread) => idsOf(answered(thread))));
  setThreads((draft) => {
    for (const id of Object.keys(draft)) delete draft[id];
    for (const thread of read) draft[thread.id] = thread;
  });
}

/**
 * Takes the thread that the server told was opened or changed, and forgets whether the user saw the
 * answer of each of its comments and replies that holds none now, as its work runs again, or that
 * holds another answer than before, as a new one came after it. Throws Error where it isn't one.
 */
export function put(value: unknown): void {
  const thread = threadOf(value);
  const before = new Map(
    (threads[thread.id]?.exchanges ?? []).map((exchange) => [exchange.id, exchange.answer]),
  );
  unsee(
    idsOf(
      thread.exchanges.filter(
        (exchange) => exchange.answer === undefined || exchange.answer !== before.get(exchange.id),
      ),
    ),
  );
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

/**
 * Gives where the work of `thread` stands as its folded row shows it: `working` where the work on
 * any of its comments and replies runs, else `waiting` where any of them waits its turn, as the
 * server holds it, the mod holds it while Claude Code is busy, or Claude Code put its work after
 * other work, else undefined.
 */
export function standingOf(thread: Thread): "working" | "waiting" | undefined {
  if (thread.exchanges.some(isWorking)) return "working";
  if (thread.exchanges.some((exchange) => WAITING.has(exchange.progress))) return "waiting";
  return undefined;
}

/** Gives whether `thread` holds an answer of Claude Code's that the user hasn't seen. */
export function hasUnseenAnswer(thread: Thread): boolean {
  return answered(thread).some((exchange) => !isSeen(exchange.id));
}

/**
 * Gives, tracked, the path of each file that holds a thread with an answer of Claude Code's that the
 * user hasn't seen, on its pull request's diff where `onDiff` is true, else on the file as it stands.
 */
export function pathsWithUnseenAnswer(onDiff: boolean): ReadonlySet<string> {
  return new Set(
    threadsOnFiles(onDiff)
      .filter((thread) => hasUnseenAnswer(thread))
      .map(({ path }) => path),
  );
}

/** Counts each answer that `thread` holds now as seen by the user. */
export function seeAnswers(thread: Thread): void {
  see(idsOf(answered(thread)));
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

/**
 * Sends `text` to the session as a prompt on the file at `path` and its lines in `range`, on the
 * whole file where `range` is undefined, or on no file where `path` is undefined too, and on the
 * file's pull request's diff where `onDiff` is true; and opens a thread of it, whose id is the
 * comment's. Resolves once the server holds it, as the session may take it only once it's done with
 * what it's doing. Throws what `ask()` of commands.ts throws where the server never held it.
 */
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

/**
 * Sends `text` to the session as the next prompt in the thread `thread`, naming its file and lines.
 * Resolves once the server holds it. Throws what `ask()` of commands.ts throws where the server
 * never held it.
 */
export async function reply(thread: string, text: string): Promise<Sent> {
  return sent("reply", { thread, comment: text });
}

/**
 * Sends the comment or reply `id` to the session again, whose work was interrupted or failed, under
 * its own id. Resolves once the server holds it. Throws what `ask()` of commands.ts throws where the
 * server never held it, as where its work isn't interrupted or failed.
 */
export async function sendAgain(id: string): Promise<Sent> {
  return sent("again", { exchange: id });
}

/**
 * Sends `answers` for the open card of the comment or reply `id`. Throws what `answerChoice()` of
 * api/server.ts throws.
 */
export async function choose(id: string, answers: Answers): Promise<void> {
  await answerChoice(id, answers);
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
