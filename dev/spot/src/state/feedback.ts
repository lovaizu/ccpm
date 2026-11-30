// What the page knows of the threads of feedback, as spot's server keeps them while it runs: each
// on a file's lines or on the file as a whole, its comment and replies each with Claude Code's
// answer once it comes; and how the user opens one, replies in it, and resolves it.
import { createStore } from "solid-js";
import { resolveThread } from "../api/server";
import { ask } from "./commands";

/** The lines a comment is on, from `start` to `end`, both counted from 1 and `start` no later. */
export type LineRange = { start: number; end: number };

/** A comment or a reply, with Claude Code's answer to it once the turn it started has ended. */
type Exchange = { id: string; comment: string; answer?: string };

/** A thread on the lines `lines` of the file at `path`, or on the whole file where it has none. */
export type Thread = { id: string; path: string; lines?: LineRange; exchanges: Exchange[] };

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
    (value.answer === undefined || typeof value.answer === "string")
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
 * Takes `list`, as the server tells it once the page's stream stands, for every thread on the page.
 * Throws Error where it isn't a list of threads.
 */
export function setAll(list: unknown): void {
  if (!Array.isArray(list)) throw new Error("spot: the server told of no list of threads");
  const read = list.map(threadOf);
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

/**
 * Sends `text` to the session as a prompt that names the file at `path`, from the working folder,
 * and its lines in `range`, or the file alone where `range` is undefined, and opens a thread of it.
 * Resolves with the thread's id once the session has taken it. Throws what `ask()` of commands.ts
 * throws, and the server takes the thread back.
 */
export async function comment(
  path: string,
  range: LineRange | undefined,
  text: string,
): Promise<string> {
  let id = "";
  await ask("comment", { path, ...range, comment: text }, (sent) => (id = sent));
  return id;
}

/**
 * Sends `text` to the session as the next prompt in the thread `thread`, naming its file and lines,
 * and resolves once the session has taken it. Throws what `ask()` of commands.ts throws, and the
 * server takes the reply back.
 */
export async function reply(thread: string, text: string): Promise<void> {
  await ask("reply", { thread, comment: text });
}

/** Takes the thread `id` off the page. Throws what `resolveThread()` of api/server.ts throws. */
export async function resolve(id: string): Promise<void> {
  await resolveThread(id);
}
