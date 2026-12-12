// What the page knows of the files of the session's repository, as the server tells it. Each path
// is from the repository's top.
import { createSignal, createStore } from "solid-js";
import { fetchImage } from "../api/server";
import { t } from "../i18n/language";
import { ask, stringsOf } from "./commands";

export { htmlAddressOf } from "../api/server";

const [changes, setChanges] = createStore<Record<string, number>>({});
const [anyChanges, setAnyChanges] = createSignal(0);

export async function pathsOfFiles(): Promise<string[]> {
  return stringsOf(await ask("tree", {}), "paths", "tree");
}

export async function linesOf(path: string): Promise<string[]> {
  return stringsOf(await ask("file", { path }), "lines", "file");
}

/** `why` is a function, so that the reason follows a switch of the language. */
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

export function markChanged(path: string): void {
  setChanges((draft) => {
    draft[path] = (draft[path] ?? 0) + 1;
  });
  setAnyChanges((count) => count + 1);
}

/** So that a computation that reads it runs again on each change. */
export function changesOf(path: string): number {
  return changes[path] ?? 0;
}

/** So that a computation that reads it runs again on each change. */
export function changesOfAny(): number {
  return anyChanges();
}
