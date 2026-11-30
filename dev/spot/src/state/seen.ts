// Which of Claude Code's answers the user has seen, by the id of the comment or reply that each
// answers, kept in the browser's storage for the page's address, so that a reload shows as new only
// the answers that the user hasn't seen.
import { createSignal } from "solid-js";

// The key under which the browser keeps the ids, for the page's address alone.
const KEY = "spot:seen";

// The ids as the browser keeps them: a JSON list of strings, which this module alone writes. A value
// of another form, as one written by hand, counts as no answer seen, as the worst it costs is
// answers shown as new once more.
function stored(): Set<string> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (Array.isArray(value) && value.every((id) => typeof id === "string")) return new Set(value);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
  }
  return new Set();
}

const [seen, setSeen] = createSignal<ReadonlySet<string>>(stored());

function keep(ids: ReadonlySet<string>): void {
  setSeen(ids);
  localStorage.setItem(KEY, JSON.stringify([...ids]));
}

/** Gives whether the user has seen the answer to the comment or reply `id`. */
export function isSeen(id: string): boolean {
  return seen().has(id);
}

/** Counts the answers to the comments and replies `ids` as seen. */
export function see(ids: string[]): void {
  if (ids.every((id) => seen().has(id))) return;
  keep(new Set([...seen(), ...ids]));
}

/**
 * Forgets each answer but those to the comments and replies `ids`, as the others' threads are gone
 * from the server for good, so that the browser keeps no more than the page shows.
 */
export function keepOnly(ids: string[]): void {
  const present = new Set(ids);
  keep(new Set([...seen()].filter((id) => present.has(id))));
}
