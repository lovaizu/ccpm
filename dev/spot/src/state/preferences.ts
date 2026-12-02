// What the user prefers of the page's look, its scheme, System, Light, or Dark, its language,
// English or Japanese, and the widths of the file tree and of the lane, as spot's server keeps it in
// spot's data folder, the same in every repository: the system's scheme, the browser's language, and
// the panes' own widths, until the user picks their own.
import { createColorScheme } from "@ui-sdk/core";
import { usePreference } from "@ui-sdk/solid/preferences";
import { createSignal } from "solid-js";
import { isObject, keep } from "../api/server";
import {
  language,
  LANGUAGES,
  type LanguageName,
  nextLanguage,
  setLanguage,
  t,
} from "../i18n/language";
import { showError } from "./notices";

// Each preference as spot's server keeps it, the server's type alone, as it holds the one form of
// them.
import type { Preferences } from "../../../../plugins/spot/server/preferences";

/** A pane whose width the user picks: the file tree, or the lane of threads. */
export type PaneName = "files" | "lane";

/** A scheme that the user picks: the system's, light, or dark. */
export type SchemeName = NonNullable<Preferences["scheme"]>;

// The schemes in the order that the header's button turns through them.
const SCHEMES: readonly SchemeName[] = ["system", "light", "dark"];

const [preferences, setPreferences] = createSignal<Preferences>({});
// The preferences as the server is to keep them, which each change starts from, as the signal gives
// its value before a change until Solid flushes it, so that a second change in the same moment
// would start from the first one's start and undo it.
let current: Preferences = {};
// Nothing goes to the server before the page has what it kept, so that the page never writes over
// it with what it starts with.
let isRestored = false;

/**
 * The page's color scheme, as UI SDK's color scheme keeps it: once given to `Preferences`, it puts
 * `data-color-scheme` on `<html>`, by which App.css picks each token's light or dark value.
 */
export const scheme = createColorScheme({ global: true });

// The preferences, as spot's server/preferences.ts checks them before it keeps them.
function preferencesOf(value: unknown): Preferences {
  const isWidth = (width: unknown) => width === undefined || typeof width === "number";
  if (
    !isObject(value) ||
    !(value.scheme === undefined || SCHEMES.includes(value.scheme as SchemeName)) ||
    !(value.language === undefined || LANGUAGES.includes(value.language as LanguageName)) ||
    !isWidth(value.files) ||
    !isWidth(value.lane)
  ) {
    throw new Error(t("notice.badPreferences"));
  }
  return value as Preferences;
}

function prefer(change: Preferences): void {
  current = { ...current, ...change };
  setPreferences(current);
  if (!isRestored) return;
  keep("/api/preferences", current).catch(showError);
}

/**
 * Takes `value`, as the server tells it once the page's stream stands, for the user's preferences,
 * shows the scheme and the language that the user picked, where they did, and from then on has the
 * server keep each change. Throws Error where it isn't preferences.
 */
export function restorePreferences(value: unknown): void {
  const kept = preferencesOf(value);
  current = kept;
  setPreferences(kept);
  isRestored = true;
  if (kept.scheme !== undefined) scheme.set(kept.scheme, { reason: "restore" });
  setLanguage(kept.language);
}

/** Gives the scheme that the header's button turns to from `name`: Light, Dark, then System. */
export function nextScheme(name: SchemeName): SchemeName {
  return (
    SCHEMES[(SCHEMES.indexOf(name) + 1) % SCHEMES.length] ??
    /* istanbul ignore next -- a remainder of the length is an index of the list */ "system"
  );
}

/**
 * Gives the scheme in use, the system's until the user picks another, and the function that turns
 * the page to the next one, as `nextScheme()` gives it, kept by the server.
 */
export function useScheme(): [inUse: () => SchemeName, turn: () => void] {
  const state = usePreference(scheme);
  const inUse = () => state().value;
  return [
    inUse,
    () => {
      const next = nextScheme(inUse());
      scheme.set(next);
      prefer({ scheme: next });
    },
  ];
}

/**
 * Gives the language in use, the browser's until the user picks another, and the function that
 * turns the page to the next one, as `nextLanguage()` of i18n/language.ts gives it, kept by the
 * server.
 */
export function useLanguage(): [inUse: () => LanguageName, turn: () => void] {
  return [
    language,
    () => {
      const next = nextLanguage(language());
      setLanguage(next);
      prefer({ language: next });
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
