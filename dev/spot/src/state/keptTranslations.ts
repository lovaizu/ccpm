// How the browser's storage keeps each file's translations and names beyond the page's life.
import * as v from "valibot";
import { Name, type PassageAsked } from "../../../../plugins/spot/server/passage";
import type { FileProse } from "./passages";

/** Whose translations and names they are. */
export type Written = Pick<PassageAsked, "language" | "model"> & Pick<FileProse, "path" | "form">;

const KEPT = "spot.translation:";

// Raise a model's with each change of the mod's translate.ts, or of what passages.ts sends, after
// which its translations kept before should go again.
const WAYS: Readonly<Record<Written["model"], number>> = { sonnet: 2, haiku: 2 };

function keyOf(by: Written, what: "names" | "block", ...text: string[]): string {
  return JSON.stringify([what, WAYS[by.model], by.model, by.language, by.form, by.path, ...text]);
}

function keptIn(key: string): string | undefined {
  return localStorage.getItem(KEPT + key) ?? undefined;
}

// Only the translations go, as another page of the same address keeps its own in the same room.
function forgetKept(): void {
  for (const name of Object.keys(localStorage)) {
    if (name.startsWith(KEPT)) localStorage.removeItem(name);
  }
}

// The translations kept before may give way, as what the user reads again goes to the model once
// more.
function keepIn(key: string, value: string): void {
  try {
    localStorage.setItem(KEPT + key, value);
  } catch (error) {
    /* istanbul ignore if -- setItem() throws QuotaExceededError alone */
    if (!(error instanceof DOMException) || error.name !== "QuotaExceededError") throw error;
    forgetKept();
    localStorage.setItem(KEPT + key, value);
  }
}

export function keptTranslation(by: Written, text: string): string | undefined {
  return keptIn(keyOf(by, "block", text));
}

export function keepTranslation(by: Written, text: string, translation: string): void {
  keepIn(keyOf(by, "block", text), translation);
}

/**
 * Undefined where none are kept, or where the file holds fewer than half of what they name: pages of
 * several repositories share one storage, so the names may be of another repository's file at the
 * same path, such as its README.md. `sides` are the file's on a diff, and else the file alone.
 */
export function keptNames(by: Written, sides: readonly FileProse[]): Name[] | undefined {
  const kept = keptIn(keyOf(by, "names"));
  if (kept === undefined) return undefined;
  const names = v.parse(v.array(Name), JSON.parse(kept));
  const words = sides
    .flatMap(({ blocks }) => blocks)
    .map(({ text }) => text)
    .join("\n")
    .toLowerCase();
  const told = names.filter(({ written }) => words.includes(written.toLowerCase()));
  return told.length * 2 < names.length ? undefined : names;
}

export function keepNames(by: Written, names: readonly Name[]): void {
  keepIn(keyOf(by, "names"), JSON.stringify(names));
}
