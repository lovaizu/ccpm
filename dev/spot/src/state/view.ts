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

// Nothing goes to the server before the page has what it kept, so that the page never writes over
// it with what it starts with.
const [state, setState] = createSignal<{ view: View; isRestored: boolean }>({
  view: { seen: [] },
  isRestored: false,
});

export function viewOf(value: unknown): View {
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

export function restoreView(view: View): void {
  setState({ view, isRestored: true });
}

/** For a page whose server lacks each change that the user made while the link was down. */
export function keepViewAgain(): void {
  keep("/api/view", state().view).catch(showError);
}

export function isRestored(): boolean {
  return state().isRestored;
}

export function keptView(): View {
  return state().view;
}

/**
 * `change` may be a function, so that it builds on each change not yet shown, which the state
 * doesn't give until Solid flushes it. It gives `undefined` where it changes nothing, so that
 * nothing goes to the server.
 */
export function keepView(change: Partial<View> | ((was: View) => Partial<View> | undefined)): void {
  let changed: Partial<View> | undefined;
  const next = setState((was) => {
    changed = typeof change === "function" ? change(was.view) : change;
    return changed === undefined ? was : { ...was, view: { ...was.view, ...changed } };
  });
  if (changed === undefined || !next.isRestored) return;
  keep("/api/view", next.view).catch(showError);
}
