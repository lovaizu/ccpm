// What spot keeps of the work in the repository's .spot/, so that the next run of its server
// goes on where the user left off: the threads, and where the user stands among them, the answers
// they've seen, the file they picked, the card open in the lane, whether a Markdown file shows
// rendered, and whether the page shows the pull request's diff; and its form on disk, a
// .gitignore that keeps all of .spot/ out of git and state.json with the rest.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readKept, writeKept } from "./kept";
import { isObject, isText, WrongMessage } from "./message";
import { isLines, isThread, type Lines, type Thread } from "./thread";

/** The folder at the repository's top that spot keeps the work in. */
export const WORK_FOLDER = ".spot";

/**
 * The card open in the lane: the comment form's, on `range` or on the whole file where `range` is
 * absent, or the thread `id`'s.
 */
export type Open = { kind: "form"; range?: Lines } | { kind: "thread"; id: string };

/**
 * Where the user stands in the work, as the page tells it: the ids of the comments and replies
 * whose answers the user has seen, the path of the file picked, from the repository's top, the
 * card open in the lane of that file, whether a Markdown file shows rendered, true or absent, or as
 * its source lines, false, and the mode, PR, `"pr"`, where the page shows the pull request's diff,
 * or absent where it shows the repository's files, Local.
 */
export type View = {
  seen: string[];
  picked?: string;
  open?: Open;
  rendered?: boolean;
  mode?: "pr";
};

/** The work as kept: the threads, in the order they were opened, and where the user stands. */
export type Work = { threads: Thread[]; view: View };

function openOf(value: unknown): Open | undefined {
  if (value === undefined) return undefined;
  if (isObject(value) && value.kind === "thread" && isText(value.id)) {
    return { kind: "thread", id: value.id };
  }
  if (isObject(value) && value.kind === "form" && value.range === undefined)
    return { kind: "form" };
  if (isObject(value) && value.kind === "form" && isLines(value.range)) {
    const { start, end, cell } = value.range;
    return { kind: "form", range: { start, end, ...(cell && { cell }) } };
  }
  throw new WrongMessage(
    'a view\'s "open" must be { "kind": "thread", "id": <a thread\'s id> }, or { "kind": "form" } with "range": { "start": <line>, "end": <line> } where it is on lines, and "cell": { "column": <column>, "header": <text>, "text": <text> } where it is on a table\'s cell, or left out where no card is open',
  );
}

/**
 * Gives where the user stands of a JSON value, `{ "seen": [<id>, ...], "picked"?: <path>, "open"?:
 * <card>, "rendered"?: <boolean>, "mode"?: "pr" }`, as the page sends it. Throws WrongMessage, naming what it
 * accepts, for any other.
 */
export function viewOf(value: unknown): View {
  if (!isObject(value)) throw new WrongMessage("a view must be a JSON object");
  const { seen, picked, rendered, mode } = value;
  if (!Array.isArray(seen) || !seen.every(isText)) {
    throw new WrongMessage('a view\'s "seen" must be a list of the ids of comments and replies');
  }
  if (picked !== undefined && !isText(picked)) {
    throw new WrongMessage(
      "a view's \"picked\" must be the path of a file from the repository's top, or left out",
    );
  }
  if (rendered !== undefined && typeof rendered !== "boolean") {
    throw new WrongMessage(
      'a view\'s "rendered" must be false where a Markdown file shows its source lines, true or left out where it shows rendered',
    );
  }
  if (mode !== undefined && mode !== "pr") {
    throw new WrongMessage(
      'a view\'s "mode" must be "pr" where the page shows the pull request\'s diff, or left out where it shows the repository\'s files',
    );
  }
  const open = openOf(value.open);
  return {
    seen,
    ...(picked !== undefined && { picked }),
    ...(open && { open }),
    ...(rendered !== undefined && { rendered }),
    ...(mode !== undefined && { mode }),
  };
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
