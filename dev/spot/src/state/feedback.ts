// What the page knows of the threads of feedback, as spot's server keeps them across its runs: each
// on a file's lines, on the file as a whole, either as it stands or in the pull request's diff, or on
// no file, as a question, its comment and replies
// each with where it stands until Claude Code's answer comes, then with the answer, Claude Code's
// quick word where one came while it waited, what Claude Code said as it handed it to a subagent
// where it did, whether the user has seen each answer, how many lie on each file, and which files
// hold an answer that the user hasn't seen; and how the user opens one, replies in it, and resolves
// it, or all on a file at once.
import { createStore } from "solid-js";
import { resolveThread } from "../api/server";
import { t } from "../i18n/language";
import { ask } from "./commands";
import { isSeen, keepOnly, see } from "./seen";

// A thread's form and its check, which spot's server takes too.
import { isThread, type Thread } from "../../../../plugins/spot/server/thread";

/**
 * A thread on the lines `lines` of the file at `path`, on the whole file where it has no lines, or a
 * question on no file where it has no path either; with `diff`, on the pull request's diff of the
 * file.
 */
export type { Thread };

/**
 * The lines a comment is on, from `start` to `end`, both counted from 1 and `start` no later, with
 * `side` where they're lines of the pull request's diff, counted on that side, and `cell` where
 * it's on one cell of a table on its one line.
 */
export type LineRange = NonNullable<Thread["lines"]>;

/**
 * A comment or a reply, with where it stands until the turn it started has ended, then with Claude
 * Code's answer to it, or `interrupted` where the user interrupted that turn; with `interim`, Claude
 * Code's quick word of what it was busy with, where one came while it waited; with `handoff`, the
 * sentence that Claude Code ended its turn with as it handed it to a subagent, whose report is then
 * the answer.
 */
export type Exchange = Thread["exchanges"][number];

const [threads, setThreads] = createStore<Record<string, Thread>>({});

// A thread in the form that spot's server/thread.ts gives it.
function threadOf(value: unknown): Thread {
  if (!isThread(value)) {
    throw new Error(t("notice.badThread"));
  }
  return value;
}

/**
 * Takes `list`, as the server tells it once the page's stream stands, for every thread on the page,
 * and forgets whether the user saw the answers of every other thread. Throws Error where it isn't a
 * list of threads.
 */
export function setAll(list: unknown): void {
  if (!Array.isArray(list)) throw new Error(t("notice.noThreads"));
  const read = list.map(threadOf);
  keepOnly(read.flatMap((thread) => thread.exchanges.map((exchange) => exchange.id)));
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

// The threads on files, on the pull request's diff where `onDiff` is true, else as the files stand.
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
 * Gives, tracked, how many threads lie on each file that holds one, on its pull request's diff
 * where `onDiff` is true, else on the file as it stands, by the file's path from the repository's
 * top, as threads open and are resolved; a file with none has no entry. Every thread that the page
 * holds is one not yet resolved, as a resolved thread leaves the page.
 */
export function countsByPath(onDiff: boolean): ReadonlyMap<string, number> {
  const counts = new Map<string, number>();
  for (const { path } of threadsOnFiles(onDiff)) {
    counts.set(path, (counts.get(path) ?? 0) + 1);
  }
  return counts;
}

// The comments and replies of `thread` that Claude Code has answered.
function answered(thread: Thread): Exchange[] {
  return thread.exchanges.filter((exchange) => exchange.answer !== undefined);
}

/** Gives whether `thread` holds an answer of Claude Code's that the user hasn't seen. */
export function hasUnseenAnswer(thread: Thread): boolean {
  return answered(thread).some((exchange) => !isSeen(exchange.id));
}

/**
 * Gives, tracked, the path of each file, from the repository's top, that holds a thread with an
 * answer of Claude Code's that the user hasn't seen, on its pull request's diff where `onDiff` is
 * true, else on the file as it stands, as answers come and the user sees them. A question on no
 * file lies on no file, so it marks none.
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
  see(answered(thread).map((exchange) => exchange.id));
}

/**
 * A comment or reply that the server holds: its id, and whether the session took it, which
 * rejects, with spot's message, where it didn't, and the server has taken it back.
 */
export type Sent = { id: string; taken: Promise<void> };

// Resolves with the command's id once the server holds it, or rejects where it doesn't.
async function sent(command: string, params: Record<string, unknown>): Promise<Sent> {
  const held = Promise.withResolvers<string>();
  const taken = ask(command, params, held.resolve).then(() => undefined);
  // A command that the server never held rejects before it gets an id.
  taken.catch(held.reject);
  return { id: await held.promise, taken };
}

/**
 * Sends `text` to the session as a prompt that names the file at `path`, from the repository's top,
 * and its lines in `range`, with its side or its cell where it has one, or the file alone where
 * `range` is undefined, or no file where `path` is undefined too, as a question, and opens a thread
 * of it, whose id is the comment's. Where `onDiff` is true, the file is the pull request's diff of
 * it, and `range` takes a side. Resolves once the server holds it, as the session may take it only
 * once it's done with what it's doing. Throws what `ask()` of commands.ts throws where the server
 * never held it.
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

/** Takes the thread `id` off the page. Throws what `resolveThread()` of api/server.ts throws. */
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
