// What the page knows of the files of the session's repository: their paths, the lines of
// each, an image's picture, and how often each, and any, has changed since the page opened, as the
// server tells it.
import { createSignal, createStore } from "solid-js";
import { fetchImage } from "../api/server";
import { t } from "../i18n/language";
import { ask } from "./commands";

const [changes, setChanges] = createStore<Record<string, number>>({});
const [anyChanges, setAnyChanges] = createSignal(0);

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

/**
 * The page can't show an image. `why` gives the reason in the language in use, so that it follows
 * a switch of the language.
 */
export class Unshown extends Error {
  readonly why: () => string;
  constructor(why: () => string) {
    super(why());
    this.why = why;
  }
}

// Why the server didn't give an image, by the status it answered with, as spot's server/image.ts
// and server/guard.ts give each.
function whyRefused(status: number): () => string {
  if (status === 401) return () => t("image.refused");
  if (status === 403) return () => t("image.outside");
  if (status === 404) return () => t("image.missing");
  if (status === 415) return () => t("image.notImage");
  return () => t("image.answered", status);
}

/**
 * Gives the image at `path`, from the repository's top, with its type: an SVG, PNG, JPEG, GIF or
 * WebP file of the repository. Throws Unshown, saying why, where the server refuses it, as for no
 * such file, a file outside the repository or one of another kind, or can't be reached, and
 * MissingToken of api/token.ts where the address holds no token.
 */
export async function imageOf(path: string): Promise<Blob> {
  let response: Response;
  try {
    response = await fetchImage(path);
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    throw new Unshown(() => t("image.unreachable"));
  }
  if (!response.ok) throw new Unshown(whyRefused(response.status));
  return response.blob();
}

/** Counts a change to the file or folder at `path`, as the server told it. */
export function markChanged(path: string): void {
  setChanges((draft) => {
    draft[path] = (draft[path] ?? 0) + 1;
  });
  setAnyChanges((count) => count + 1);
}

/**
 * Gives how many changes to the file at `path` the server has told since the page opened, so that
 * a computation that reads it runs again on each.
 */
export function changesOf(path: string): number {
  return changes[path] ?? 0;
}

/**
 * Gives how many changes to any file or folder the server has told since the page opened, so that
 * a computation that reads it runs again on each.
 */
export function changesOfAny(): number {
  return anyChanges();
}
