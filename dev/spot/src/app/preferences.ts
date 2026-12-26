// What the page holds of Preferences, and when it's sent. A change of a model reaches only the
// workers, or the translations, that start after it.
import { createColorScheme } from "@ui-sdk/core";
import { usePreference } from "@ui-sdk/solid/preferences";
import { type Accessor, createSignal } from "solid-js";
import type { Language } from "../../../../plugins/spot/contract/languages";
import {
  MODEL_UNTIL_PICKED,
  type ModelName,
  nextModel,
  nextTranslationModel,
  type TranslationModel,
} from "../../../../plugins/spot/contract/models";
import {
  nextScheme,
  type Preferences as Kept,
  type PreferencesChange,
  type Scheme,
} from "../../../../plugins/spot/contract/preferences";
import type { Client } from "../api/client";
import { browsersLanguage, nextLanguage } from "../i18n/words";

export type ShowError = (error: unknown) => void;

/** The language the user picked, and the one in use, the browser's until they pick one. */
export type PickedLanguage = {
  language: Accessor<Language>;
  picked: Accessor<Language | undefined>;
  pick(language: Language | undefined): void;
};

// App makes it ahead of the client, whose words follow the language.
export function createPickedLanguage(): PickedLanguage {
  const [picked, setPicked] = createSignal<Language | undefined>(undefined);
  return {
    language: () => picked() ?? browsersLanguage(),
    picked,
    pick: (language) => setPicked(language),
  };
}

export type Preferences = {
  language: Accessor<Language>;
  turnLanguage(): void;
  /**
   * Once given to `Preferences` of UI SDK, it puts `data-color-scheme` on `<html>`, by which
   * App.css picks each token's light or dark value.
   */
  scheme: ReturnType<typeof createColorScheme>;
  schemeInUse: Accessor<Scheme>;
  turnScheme(): void;
  model: Accessor<ModelName>;
  turnModel(): Promise<void>;
  translationModel: Accessor<TranslationModel>;
  turnTranslationModel(): Promise<void>;
  /** As the first `ready` gave them. */
  restore(kept: Kept): void;
  /** The models alone, as the page holds the language and the scheme itself after the first. */
  restoreModels(kept: Kept): void;
  send(change: PreferencesChange): void;
  /** For a server that lacks each change that the user made while the link was down. */
  resend(): void;
};

// The server keeps no scheme where the page follows the system's.
const schemeKeptAs = (scheme: Scheme) => (scheme === "system" ? null : scheme);

export function makePreferences(
  client: Client,
  showError: ShowError,
  picked: PickedLanguage,
): Preferences {
  const scheme = createColorScheme({ global: true });
  const schemeState = usePreference(scheme);
  const [model, setModel] = createSignal<ModelName>("session");
  const [translationModel, setTranslationModel] =
    createSignal<TranslationModel>(MODEL_UNTIL_PICKED);
  // What the server holds of the models, which the signals give only once Solid flushes them.
  let kept: { model: ModelName; translationModel: TranslationModel } = {
    model: "session",
    translationModel: MODEL_UNTIL_PICKED,
  };
  let language: Language | undefined;

  function send(change: PreferencesChange): void {
    client.changePreferences(change).catch(showError);
  }

  function restoreModels(answer: Kept): void {
    kept = {
      model: answer.model ?? "session",
      translationModel: answer.translationModel ?? MODEL_UNTIL_PICKED,
    };
    setModel(kept.model);
    setTranslationModel(kept.translationModel);
  }

  // One turn waits for the one before, so that each turns from what the server then holds.
  let turning = Promise.resolve();
  function turn(change: () => PreferencesChange): Promise<void> {
    turning = turning.then(async () => {
      try {
        restoreModels(await client.changePreferences(change()));
      } catch (error) {
        showError(error);
      }
    });
    return turning;
  }

  return {
    language: picked.language,
    turnLanguage() {
      language = nextLanguage(language ?? browsersLanguage());
      picked.pick(language);
      send({ language });
    },
    scheme,
    schemeInUse: () => schemeState().value,
    turnScheme() {
      const next = nextScheme(scheme.get().value);
      scheme.set(next);
      send({ scheme: schemeKeptAs(next) });
    },
    model,
    turnModel: () =>
      turn(() => {
        const next = nextModel(kept.model);
        return { model: next === "session" ? null : next };
      }),
    translationModel,
    turnTranslationModel: () =>
      turn(() => ({ translationModel: nextTranslationModel(kept.translationModel) })),
    restore(answer) {
      restoreModels(answer);
      if (answer.scheme !== undefined) scheme.set(answer.scheme, { reason: "restore" });
      language = answer.language;
      picked.pick(language);
    },
    restoreModels,
    send,
    resend() {
      send({
        scheme: schemeKeptAs(scheme.get().value),
        ...(language !== undefined && { language }),
      });
    },
  };
}
