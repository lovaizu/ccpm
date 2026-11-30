// Where the user stands in the work: the answers they've seen, the file they picked, and the card
// open in that file's lane, as spot's server keeps them in the working folder's .spot/, so that a
// reload, or the page of the server's next run, goes on where the user left off.
import { toast } from "@ui-sdk/solid/toast";
import { createSignal } from "solid-js";
import { keep } from "../api/server";

/** The lines a card is on, from `start` to `end`, both counted from 1 and `start` no later. */
type Lines = { start: number; end: number };

/**
 * The card open in the lane: the comment form's, on `range` or on the whole file where it has none,
 * or the thread `id`'s. Also in spot's server, as server/work.ts's Open.
 */
export type Open = { kind: "form"; range?: Lines } | { kind: "thread"; id: string };

/**
 * The ids of the comments and replies whose answers the user has seen, the path of the file picked,
 * and the card open in its lane. Also in spot's server, as server/work.ts's View.
 */
type View = { seen: string[]; picked?: string; open?: Open };

const [view, setView] = createSignal<View>({ seen: [] });
// Nothing goes to the server before the page has what it kept, so that the page never writes over
// it with what it starts with.
const [isRestored, setRestored] = createSignal(false);

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Where the user stands, as spot's server/work.ts checks it before it keeps it.
function viewOf(value: unknown): View {
  if (
    !isObject(value) ||
    !Array.isArray(value.seen) ||
    !value.seen.every((id) => typeof id === "string") ||
    (value.picked !== undefined && typeof value.picked !== "string") ||
    (value.open !== undefined && !isObject(value.open))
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
  setView(viewOf(value));
  setRestored(true);
}

/** Gives whether the page has where the user stands from the server, which `restoreView()` takes. */
export { isRestored };

/** Gives where the user stands as the page knows it now, tracked. */
export function keptView(): View {
  return view();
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
}): void {
  const next = { ...view(), ...change };
  setView(next);
  if (!isRestored()) return;
  keep("/api/view", next).catch((error: Error) => toast.error(error.message));
}
