// What spot keeps of the work in the working folder's .spot/, so that the next run of its server
// goes on where the user left off: the threads, and where the user stands among them, the answers
// they've seen, the file they picked, and the card open in the lane; and its form on disk, a
// .gitignore that keeps all of .spot/ out of git and state.json with the rest.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readKept, writeKept } from "./kept";
import { isObject, PROGRESS, WrongMessage } from "./relay";
import type { Thread } from "./threads";

/** The folder of the working folder that spot keeps the work in. */
export const WORK_FOLDER = ".spot";

/** The lines a card is on, from `start` to `end`, both counted from 1 and `start` no later. */
type Lines = { start: number; end: number };

/**
 * The card open in the lane: the comment form's, on `range` or on the whole file where `range` is
 * absent, or the thread `id`'s. Also in the page, as routes/index.tsx's Open.
 */
type Open = { kind: "form"; range?: Lines } | { kind: "thread"; id: string };

/**
 * Where the user stands in the work, as the page tells it: the ids of the comments and replies
 * whose answers the user has seen, the path of the file picked, from the working folder, and the
 * card open in the lane of that file.
 */
export type View = { seen: string[]; picked?: string; open?: Open };

/** The work as kept: the threads, in the order they were opened, and where the user stands. */
export type Work = { threads: Thread[]; view: View };

function isLine(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1;
}

function isLines(value: unknown): value is Lines {
  return isObject(value) && isLine(value.start) && isLine(value.end) && value.end >= value.start;
}

function isText(value: unknown): value is string {
  return typeof value === "string" && value !== "";
}

function openOf(value: unknown): Open | undefined {
  if (value === undefined) return undefined;
  if (isObject(value) && value.kind === "thread" && isText(value.id)) {
    return { kind: "thread", id: value.id };
  }
  if (isObject(value) && value.kind === "form" && value.range === undefined)
    return { kind: "form" };
  if (isObject(value) && value.kind === "form" && isLines(value.range)) {
    return { kind: "form", range: { start: value.range.start, end: value.range.end } };
  }
  throw new WrongMessage(
    'a view\'s "open" must be { "kind": "thread", "id": <a thread\'s id> }, or { "kind": "form" } with "range": { "start": <line>, "end": <line> } where it is on lines, or left out where no card is open',
  );
}

/**
 * Gives where the user stands of a JSON value, `{ "seen": [<id>, ...], "picked"?: <path>, "open"?:
 * <card> }`, as the page sends it. Throws WrongMessage, naming what it accepts, for any other.
 */
export function viewOf(value: unknown): View {
  if (!isObject(value)) throw new WrongMessage("a view must be a JSON object");
  const { seen, picked } = value;
  if (!Array.isArray(seen) || !seen.every(isText)) {
    throw new WrongMessage('a view\'s "seen" must be a list of the ids of comments and replies');
  }
  if (picked !== undefined && !isText(picked)) {
    throw new WrongMessage(
      'a view\'s "picked" must be the path of a file from the working folder, or left out',
    );
  }
  const open = openOf(value.open);
  return { seen, ...(picked !== undefined && { picked }), ...(open && { open }) };
}

function isExchange(value: unknown): boolean {
  return (
    isObject(value) &&
    isText(value.id) &&
    typeof value.comment === "string" &&
    (value.progress === undefined || PROGRESS.includes(value.progress as never)) &&
    (value.answer === undefined || typeof value.answer === "string") &&
    (value.interrupted === undefined || value.interrupted === true)
  );
}

function isThread(value: unknown): value is Thread {
  return (
    isObject(value) &&
    isText(value.id) &&
    isText(value.path) &&
    (value.lines === undefined || isLines(value.lines)) &&
    Array.isArray(value.exchanges) &&
    value.exchanges.every(isExchange)
  );
}

function workOf(value: unknown): Work {
  if (!isObject(value) || !Array.isArray(value.threads) || !value.threads.every(isThread)) {
    throw new WrongMessage('its "threads" must be the list of threads that spot wrote');
  }
  return { threads: value.threads, view: viewOf(value.view) };
}

/**
 * Gives the work kept in `folder`'s .spot/, or no thread and no answer seen where none is kept.
 * Throws Unreadable of kept.ts, naming the file and what to do, where it can't be read.
 */
export function readWork(folder: string): Work {
  return (
    readKept(join(folder, WORK_FOLDER, "state.json"), workOf) ?? {
      threads: [],
      view: { seen: [] },
    }
  );
}

/**
 * Keeps `work` in `folder`'s .spot/, in place of what it held, making the folder with its
 * .gitignore where it isn't there.
 */
export function writeWork(folder: string, work: Work): void {
  const kept = join(folder, WORK_FOLDER);
  if (!existsSync(kept)) {
    mkdirSync(kept);
    // The folder's own, so that git leaves it out in any repository, without a line of the user's.
    writeFileSync(join(kept, ".gitignore"), "*\n");
  }
  writeKept(join(kept, "state.json"), work);
}
