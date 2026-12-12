// What the user prefers of the page and its workers, as spot's server keeps it in spot's data
// folder, the same in every repository.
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

export type PaneName = "files" | "lane";

export type SchemeName = NonNullable<Preferences["scheme"]>;

const SCHEMES: readonly SchemeName[] = ["system", "light", "dark"];

type ModelAlias = NonNullable<Preferences["model"]>;

const ALIASES: readonly ModelAlias[] = ["opus", "sonnet", "haiku"];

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
 * Once given to `Preferences`, UI SDK puts `data-color-scheme` on `<html>`, by which App.css picks
 * each token's light or dark value.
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

export function restorePreferences(value: unknown): void {
  const kept = preferencesOf(value);
  current = kept;
  setPreferences(kept);
  isRestored = true;
  if (kept.scheme !== undefined) scheme.set(kept.scheme, { reason: "restore" });
  setLanguage(kept.language);
}

export function nextScheme(name: SchemeName): SchemeName {
  return (
    SCHEMES[(SCHEMES.indexOf(name) + 1) % SCHEMES.length] ??
    /* istanbul ignore next -- a remainder of the length is an index of the list */ "system"
  );
}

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

export function nextModel(name: ModelName): ModelName {
  return (
    MODELS[(MODELS.indexOf(name) + 1) % MODELS.length] ??
    /* istanbul ignore next -- a remainder of the length is an index of the list */ "session"
  );
}

function modelIn(kept: Preferences): ModelName {
  return kept.model ?? "session";
}

// A change of the model reaches only the workers that the mod starts after it.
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

export function widthPxOf(pane: PaneName): number | undefined {
  return preferences()[pane];
}

export function keepWidthPx(pane: PaneName, widthPx: number): void {
  prefer({ [pane]: widthPx });
}
