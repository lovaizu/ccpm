// What the user prefers of the page and its workers, as spot's server keeps it in spot's data
// folder, the same in every repository.
import { createColorScheme } from "@ui-sdk/core";
import { usePreference } from "@ui-sdk/solid/preferences";
import { createSignal, untrack } from "solid-js";
import {
  MODEL_UNTIL_PICKED,
  TRANSLATION_MODELS,
  type TranslationModel,
} from "../../../../plugins/spot/server/translationModel";
import { keep, readByServer } from "../api/server";
import {
  language,
  type LanguageName,
  nextLanguage,
  pickedLanguage,
  setLanguage,
  t,
} from "../i18n/language";
import { showError } from "./notices";

// Each preference as spot's server keeps it, and their check, as the server holds the one form of
// them.
import {
  preferencesOf as checkedPreferences,
  type Preferences,
} from "../../../../plugins/spot/server/preferences";

export type PaneName = "files" | "lane";

export type SchemeName = NonNullable<Preferences["scheme"]>;

const SCHEMES = ["system", "light", "dark"] as const satisfies readonly SchemeName[];

type ModelAlias = NonNullable<Preferences["model"]>;

export type ModelName = "session" | ModelAlias;

const MODELS = ["session", "opus", "sonnet", "haiku"] as const satisfies readonly ModelName[];

function nextOf<T>(all: readonly [T, ...T[]], one: T): T {
  return all[all.indexOf(one) + 1] ?? all[0];
}

// The page's language and UI SDK's color scheme hold the other two preferences, which the record
// takes from them as it's kept.
type Own = Omit<Preferences, "language" | "scheme">;

const [preferences, setPreferences] = createSignal<Own>({});
// Nothing goes to the server before the page has what it kept, so that the page never writes over
// it with what it starts with.
let isRestored = false;

/**
 * Once given to `Preferences`, UI SDK puts `data-color-scheme` on `<html>`, by which App.css picks
 * each token's light or dark value.
 */
export const scheme = createColorScheme({ global: true });

export function preferencesOf(value: unknown): Preferences {
  return readByServer(checkedPreferences, value, (why) => t("notice.badPreferences", why));
}

// `language` is given where the page's language was set in the same moment, as its signal gives
// the value before the change until Solid flushes it.
function keepRecord({ own = untrack(preferences), language = pickedLanguage() } = {}): void {
  if (!isRestored) return;
  const chosen = scheme.get().value;
  keep("/api/preferences", {
    ...(chosen !== "system" && { scheme: chosen }),
    ...(language !== undefined && { language }),
    ...own,
  }).catch(showError);
}

/**
 * `change` may be a function, so that it builds on each change not yet shown, which the signal
 * doesn't give until Solid flushes it.
 */
function prefer(change: Own | ((was: Own) => Own)): void {
  const own = setPreferences((was) => ({
    ...was,
    ...(typeof change === "function" ? change(was) : change),
  }));
  keepRecord({ own });
}

export function restorePreferences({ scheme: kept, language: picked, ...own }: Preferences): void {
  setPreferences(own);
  isRestored = true;
  if (kept !== undefined) scheme.set(kept, { reason: "restore" });
  setLanguage(picked);
}

/** For a page whose server lacks each change that the user made while the link was down. */
export function keepPreferencesAgain(): void {
  keepRecord();
}

export function nextScheme(name: SchemeName): SchemeName {
  return nextOf<SchemeName>(SCHEMES, name);
}

export function useScheme(): [inUse: () => SchemeName, turn: () => void] {
  const state = usePreference(scheme);
  const inUse = () => state().value;
  return [
    inUse,
    () => {
      const next = nextScheme(inUse());
      scheme.set(next);
      keepRecord();
    },
  ];
}

export function useLanguage(): [inUse: () => LanguageName, turn: () => void] {
  return [
    language,
    () => {
      const next = nextLanguage(language());
      setLanguage(next);
      keepRecord({ language: next });
    },
  ];
}

export function nextModel(name: ModelName): ModelName {
  return nextOf<ModelName>(MODELS, name);
}

function modelIn(kept: Own): ModelName {
  return kept.model ?? "session";
}

// A change of the model reaches only the workers that the mod starts after it.
export function useModel(): [inUse: () => ModelName, turn: () => void] {
  const inUse = () => modelIn(preferences());
  return [
    inUse,
    () => {
      prefer((was) => {
        const next = nextModel(modelIn(was));
        return { model: next === "session" ? undefined : next };
      });
    },
  ];
}

function translationModelIn(kept: Own): TranslationModel {
  return kept.translationModel ?? MODEL_UNTIL_PICKED;
}

export function nextTranslationModel(model: TranslationModel): TranslationModel {
  return nextOf<TranslationModel>(TRANSLATION_MODELS, model);
}

/** Of the model that translates, a pick apart from the workers' model. */
export function useTranslationModel(): [inUse: () => TranslationModel, turn: () => void] {
  const inUse = () => translationModelIn(preferences());
  return [
    inUse,
    () => prefer((was) => ({ translationModel: nextTranslationModel(translationModelIn(was)) })),
  ];
}

export function useFilesHidden(): [isHidden: () => boolean, turn: () => void] {
  const isHidden = () => preferences().filesHidden === true;
  return [
    isHidden,
    () => {
      prefer((was) => ({ filesHidden: was.filesHidden !== true }));
    },
  ];
}

export function widthPxOf(pane: PaneName): number | undefined {
  return preferences()[pane];
}

export function keepWidthPx(pane: PaneName, widthPx: number): void {
  prefer({ [pane]: widthPx });
}
