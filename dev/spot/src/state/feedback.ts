// What the page knows of the threads of feedback, as spot's server keeps them across its runs: each
// on a file's lines or on the file as a whole, its comment and replies each with where it stands
// until Claude Code's answer comes, then with the answer, and whether the user has seen each
// answer; and how the user opens one, replies in it, and resolves it.
import { createStore } from "solid-js";
import { resolveThread } from "../api/server";
import { ask } from "./commands";
import { isSeen, keepOnly, see } from "./seen";

// A thread as spot's server tells it, the server's type alone, as it holds the one form of a thread.
import type { Thread } from "../../../../plugins/spot/server/threads";

/** A thread on the lines `lines` of the file at `path`, or on the whole file where it has none. */
export type { Thread };

/** The lines a comment is on, from `start` to `end`, both counted from 1 and `start` no later. */
export type LineRange = NonNullable<Thread["lines"]>;

/**
 * A comment or a reply, with where it stands until the turn it started has ended, then with Claude
 * Code's answer to it, or `interrupted` where the user interrupted that turn.
 */
export type Exchange = Thread["exchanges"][number];

// Where a comment or reply stands until the turn that it started ends.
type Progress = NonNullable<Exchange["progress"]>;

// Also in the server, as server/relay.ts's PROGRESS, as the page takes the server's types alone.
const PROGRESS: readonly unknown[] = ["taken", "waiting", "running"] satisfies Progress[];

const [threads, setThreads] = createStore<Record<string, Thread>>({});

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isLine(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1;
}

function isExchange(value: unknown): value is Exchange {
  return (
    isObject(value) &&
    typeof value.id === "string" &&
    typeof value.comment === "string" &&
    (value.progress === undefined || PROGRESS.includes(value.progress)) &&
    (value.answer === undefined || typeof value.answer === "string") &&
    (value.interrupted === undefined || value.interrupted === true)
  );
}

function isLines(value: unknown): value is LineRange | undefined {
  return value === undefined || (isObject(value) && isLine(value.start) && isLine(value.end));
}

// A thread as spot's server/threads.ts writes it.
function threadOf(value: unknown): Thread {
  if (
    !isObject(value) ||
    typeof value.id !== "string" ||
    typeof value.path !== "string" ||
    !isLines(value.lines) ||
    !Array.isArray(value.exchanges) ||
    !value.exchanges.every(isExchange)
  ) {
    throw new Error("spot: the server told of a thread that the page can't read");
  }
  return value as Thread;
}

/**
 * Takes `list`, as the server tells it once the page's stream stands, for every thread on the page,
 * and forgets whether the user saw the answers of every other thread. Throws Error where it isn't a
 * list of threads.
 */
export function setAll(list: unknown): void {
  if (!Array.isArray(list)) throw new Error("spot: the server told of no list of threads");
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

/** Gives the threads on the file at `path`, in the order they were opened. */
export function threadsOn(path: string): Thread[] {
  return Object.values(threads).filter((thread) => thread.path === path);
}

// The comments and replies of `thread` that Claude Code has answered.
function answered(thread: Thread): Exchange[] {
  return thread.exchanges.filter((exchange) => exchange.answer !== undefined);
}

/** Gives whether `thread` holds an answer of Claude Code's that the user hasn't seen. */
export function hasUnseenAnswer(thread: Thread): boolean {
  return answered(thread).some((exchange) => !isSeen(exchange.id));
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
 * Sends `text` to the session as a prompt that names the file at `path`, from the working folder,
 * and its lines in `range`, or the file alone where `range` is undefined, and opens a thread of it,
 * whose id is the comment's. Resolves once the server holds it, as the session may take it only
 * once it's done with what it's doing. Throws what `ask()` of commands.ts throws where the server
 * never held it.
 */
export async function comment(
  path: string,
  range: LineRange | undefined,
  text: string,
): Promise<Sent> {
  return sent("comment", { path, ...range, comment: text });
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
