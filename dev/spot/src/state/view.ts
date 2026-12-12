// Where the user stands in the work, as spot's server keeps it in the repository's .spot/, so that a
// reload, or the page of the server's next run, goes on where the user left off.
import { createSignal } from "solid-js";
import { isObject, keep } from "../api/server";
import { t } from "../i18n/language";
import { showError } from "./notices";

// Where the user stands as spot's server keeps it, the server's types alone, as it holds the one
// form of it.
import type { Open, View } from "../../../../plugins/spot/server/work";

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

function viewOf(value: unknown): View {
  if (
    !isObject(value) ||
    !Array.isArray(value.seen) ||
    !value.seen.every((id) => typeof id === "string") ||
    (value.picked !== undefined && typeof value.picked !== "string") ||
    (value.open !== undefined && !isObject(value.open)) ||
    (value.rendered !== undefined && typeof value.rendered !== "boolean") ||
    (value.mode !== undefined && value.mode !== "pr")
  ) {
    throw new Error(t("notice.badView"));
  }
  return value as View;
}

export function restoreView(value: unknown): void {
  current = viewOf(value);
  restored = true;
  setView(current);
  setRestored(true);
}

export { isRestored };

export { keptView };

/** Untracked, for a change that starts from it. */
export function viewNow(): View {
  return current;
}

export function keepView(change: Partial<View>): void {
  current = { ...current, ...change };
  setView(current);
  if (!restored) return;
  keep("/api/view", current).catch(showError);
}
