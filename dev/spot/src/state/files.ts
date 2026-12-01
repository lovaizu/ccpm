// What the page knows of the files of the session's repository: their paths, the lines of
// each, and how often each has changed since the page opened, as the server tells it.
import { createStore } from "solid-js";
import { t } from "../i18n/language";
import { ask } from "./commands";

const [changes, setChanges] = createStore<Record<string, number>>({});

// The result's field of strings, as spot's scripts/tree.ts and scripts/file.ts write it.
function stringsOf(result: unknown, field: string, command: string): string[] {
  const value = (result as Record<string, unknown> | null)?.[field];
  if (!Array.isArray(value) || !value.every((item) => typeof item === "string")) {
    throw new Error(t("notice.noStrings", command, field));
  }
  return value;
}

/**
 * Gives the path, from the repository's top, of each file that git holds or would add there. Throws
 * what `ask()` of commands.ts throws, and Error where the result holds no paths.
 */
export async function pathsOfFiles(): Promise<string[]> {
  return stringsOf(await ask("tree", {}), "paths", "tree");
}

/**
 * Gives the lines of the file at `path`, from the repository's top, each without its line ending, or
 * [] for an empty file. Throws what `ask()` of commands.ts throws, such as spot's refusal of a
 * binary file, and Error where the result holds no lines.
 */
export async function linesOf(path: string): Promise<string[]> {
  return stringsOf(await ask("file", { path }), "lines", "file");
}

/** Counts a change to the file or folder at `path`, as the server told it. */
export function markChanged(path: string): void {
  setChanges((draft) => {
    draft[path] = (draft[path] ?? 0) + 1;
  });
}

/**
 * Gives how many changes to the file at `path` the server has told since the page opened, so that
 * a computation that reads it runs again on each.
 */
export function changesOf(path: string): number {
  return changes[path] ?? 0;
}
