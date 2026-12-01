// Where the user stands in the work: the answers they've seen, the file they picked, the card open
// in that file's lane, and whether a Markdown file shows rendered, as spot's server keeps them in
// the repository's .spot/, so that a reload, or the page of the server's next run, goes on where the
// user left off.
import { toast } from "@ui-sdk/solid/toast";
import { createSignal } from "solid-js";
import { isObject, keep } from "../api/server";

// Where the user stands as spot's server keeps it, the server's types alone, as it holds the one
// form of it.
import type { Open, View } from "../../../../plugins/spot/server/work";

/**
 * The card open in the lane: the comment form's, on `range` or on the whole file where it has none,
 * or the thread `id`'s.
 */
export type { Open };

const [keptView, setView] = createSignal<View>({ seen: [] });
// Nothing goes to the server before the page has what it kept, so that the page never writes over
// it with what it starts with.
const [isRestored, setRestored] = createSignal(false);
// Where the user stands as the server is to keep it, and whether the page has what the server kept,
// which each change starts from, as a signal gives its value before a change until Solid flushes
// it, so that a change in the same moment as another, or as the page takes what the server kept,
// would start from the start of that moment and undo it.
let current: View = { seen: [] };
let restored = false;

// Where the user stands, as spot's server/work.ts checks it before it keeps it.
function viewOf(value: unknown): View {
  if (
    !isObject(value) ||
    !Array.isArray(value.seen) ||
    !value.seen.every((id) => typeof id === "string") ||
    (value.picked !== undefined && typeof value.picked !== "string") ||
    (value.open !== undefined && !isObject(value.open)) ||
    (value.rendered !== undefined && typeof value.rendered !== "boolean")
  ) {
    throw new Error("spot: the server told of where you stand in a form that the page can't read");
  }
  return value as View;
}

/**
 * Takes `value`, as the server tells it once the page's stream stands, for where the user stands,
 * and from then on has the server keep each change. Throws Error where it isn't one.
 */
export function restoreView(value: unknown): void {
  current = viewOf(value);
  restored = true;
  setView(current);
  setRestored(true);
}

/** Gives whether the page has where the user stands from the server, which `restoreView()` takes. */
export { isRestored };

/** Gives where the user stands as the page knows it now, tracked. */
export { keptView };

/**
 * Gives where the user stands with each change made so far, `keepView()`'s of this moment among
 * them, untracked, for a change that starts from it.
 */
export function viewNow(): View {
  return current;
}

/**
 * Changes where the user stands by `change`, a field set to undefined leaving it out, and has the
 * server keep it, once the page has what the server kept. Notifies the user of why where the server
 * didn't keep it.
 */
export function keepView(change: {
  seen?: string[];
  picked?: string | undefined;
  open?: Open | undefined;
  rendered?: boolean;
}): void {
  current = { ...current, ...change };
  setView(current);
  if (!restored) return;
  keep("/api/view", current).catch((error: Error) => toast.error(error.message));
}
