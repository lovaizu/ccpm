// What the user prefers of the page's look, Light or Dark and the widths of the file tree and of
// the lane, as spot's server keeps it in spot's data folder, the same in every repository: the
// system's light or dark, and the panes' own widths, until the user picks their own.
import { createColorScheme } from "@ui-sdk/core";
import { usePreference } from "@ui-sdk/solid/preferences";
import { toast } from "@ui-sdk/solid/toast";
import { createSignal } from "solid-js";
import { keep } from "../api/server";

/**
 * Each preference, left out until the user picks it: the color scheme, and the widths of the file
 * tree, `files`, and of the lane, `lane`, in CSS pixels. Also in spot's server, as
 * server/preferences.ts's Preferences.
 */
type Preferences = { scheme?: "light" | "dark"; files?: number; lane?: number };

/** A pane whose width the user picks: the file tree, or the lane of threads. */
export type PaneName = "files" | "lane";

const [preferences, setPreferences] = createSignal<Preferences>({});
// The preferences as the server is to keep them, which each change starts from, read by no
// computation.
let current: Preferences = {};
// Nothing goes to the server before the page has what it kept, so that the page never writes over
// it with what it starts with.
let isRestored = false;

/**
 * The page's color scheme, as UI SDK's color scheme keeps it: once given to `Preferences`, it puts
 * `data-color-scheme` on `<html>`, by which App.css picks each token's light or dark value.
 */
export const scheme = createColorScheme({ global: true });

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// The preferences, as spot's server/preferences.ts checks them before it keeps them.
function preferencesOf(value: unknown): Preferences {
  const isWidth = (width: unknown) => width === undefined || typeof width === "number";
  if (
    !isObject(value) ||
    !(value.scheme === undefined || value.scheme === "light" || value.scheme === "dark") ||
    !isWidth(value.files) ||
    !isWidth(value.lane)
  ) {
    throw new Error("spot: the server told of preferences in a form that the page can't read");
  }
  return value as Preferences;
}

function prefer(change: Preferences): void {
  current = { ...current, ...change };
  const next = current;
  setPreferences(next);
  if (!isRestored) return;
  keep("/api/preferences", next).catch((error: Error) => toast.error(error.message));
}

/**
 * Takes `value`, as the server tells it once the page's stream stands, for the user's preferences,
 * shows the scheme that the user picked, where they did, and from then on has the server keep each
 * change. Throws Error where it isn't preferences.
 */
export function restorePreferences(value: unknown): void {
  const kept = preferencesOf(value);
  current = kept;
  setPreferences(kept);
  isRestored = true;
  if (kept.scheme !== undefined) scheme.set(kept.scheme, { reason: "restore" });
}

/**
 * Gives the scheme that the page shows, light or dark, or undefined before the browser tells the
 * system's, and the function that has the page show the one the user picks from then on, kept by
 * the server.
 */
export function useScheme(): [
  shown: () => "light" | "dark" | undefined,
  pick: (picked: "light" | "dark") => void,
] {
  const state = usePreference(scheme);
  const shown = () => {
    const now = state().resolved;
    return now === "unknown" ? undefined : now;
  };
  return [
    shown,
    (picked) => {
      scheme.set(picked);
      prefer({ scheme: picked });
    },
  ];
}

/**
 * Gives the width, in CSS pixels, that the user picked for the pane `pane`, or undefined until they
 * pick one, tracked.
 */
export function widthOf(pane: PaneName): number | undefined {
  return preferences()[pane];
}

/** Keeps `width`, in CSS pixels, as the width that the user picked for the pane `pane`. */
export function keepWidth(pane: PaneName, width: number): void {
  prefer({ [pane]: width });
}
