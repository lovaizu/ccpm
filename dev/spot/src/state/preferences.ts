// What the user prefers of the page's look, its scheme, its language, and the widths of its panes,
// and the workers' model, as spot's server keeps it in spot's data folder, the same in every
// repository.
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

const SCHEMES: readonly SchemeName[] = ["system", "light", "dark"];

type ModelAlias = NonNullable<Preferences["model"]>;

const ALIASES: readonly ModelAlias[] = ["opus", "sonnet", "haiku"];

/** A model that the user picks for the workers: the session's, or Opus, Sonnet, or Haiku. */
export type ModelName = "session" | ModelAlias;

const MODELS: readonly ModelName[] = ["session", ...ALIASES];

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

function preferencesOf(value: unknown): Preferences {
  const isWidth = (width: unknown) => width === undefined || typeof width === "number";
  if (
    !isObject(value) ||
    !(value.scheme === undefined || SCHEMES.includes(value.scheme as SchemeName)) ||
    !(value.language === undefined || LANGUAGES.includes(value.language as LanguageName)) ||
    !isWidth(value.files) ||
    !isWidth(value.lane) ||
    !(value.model === undefined || ALIASES.includes(value.model as ModelAlias))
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
 * Gives the model that the header's button turns the workers to from `name`: Opus, Sonnet, Haiku,
 * then the session's.
 */
export function nextModel(name: ModelName): ModelName {
  return (
    MODELS[(MODELS.indexOf(name) + 1) % MODELS.length] ??
    /* istanbul ignore next -- a remainder of the length is an index of the list */ "session"
  );
}

function modelIn(kept: Preferences): ModelName {
  return kept.model ?? "session";
}

/**
 * Gives the workers' model in use, the session's until the user picks another, tracked, and the
 * function that turns it to the next one, as `nextModel()` gives it, kept by the server, which
 * keeps no model for the session's. The mod starts each worker after the change in it.
 */
export function useModel(): [inUse: () => ModelName, turn: () => void] {
  const inUse = () => modelIn(preferences());
  return [
    inUse,
    () => {
      const next = nextModel(modelIn(current));
      prefer({ model: next === "session" ? undefined : next });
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
