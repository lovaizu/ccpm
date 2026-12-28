import { createColorScheme } from "@ui-sdk/core";
import { usePreference } from "@ui-sdk/solid/preferences";
import { type Accessor, createSignal, type Setter } from "solid-js";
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

export type PickedLanguage = {
  language: Accessor<Language>;
  picked: Accessor<Language | undefined>;
  pick: Setter<Language | undefined>;
};

export function createPickedLanguage(): PickedLanguage {
  const [picked, setPicked] = createSignal<Language | undefined>(undefined);
  return {
    language: () => picked() ?? browsersLanguage(),
    picked,
    pick: setPicked,
  };
}

export type Preferences = {
  language: Accessor<Language>;
  turnLanguage(): void;
  scheme: ReturnType<typeof createColorScheme>;
  schemeInUse: Accessor<Scheme>;
  turnScheme(): void;
  model: Accessor<ModelName>;
  turnModel(): Promise<void>;
  translationModel: Accessor<TranslationModel>;
  turnTranslationModel(): Promise<void>;
  restore(kept: Kept): void;
  restoreModels(kept: Kept): void;
  send(change: PreferencesChange): void;
  resend(): void;
};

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

  function send(change: PreferencesChange): void {
    client.changePreferences(change).catch(showError);
  }

  function restoreModels(answer: Kept): void {
    setModel(answer.model ?? "session");
    setTranslationModel(answer.translationModel ?? MODEL_UNTIL_PICKED);
  }

  let lastTurn = Promise.resolve();
  function turn(change: () => PreferencesChange): Promise<void> {
    lastTurn = lastTurn.then(async () => {
      try {
        restoreModels(await client.changePreferences(change()));
      } catch (error) {
        showError(error);
      }
    });
    return lastTurn;
  }

  return {
    language: picked.language,
    turnLanguage() {
      send({ language: picked.pick((now) => nextLanguage(now ?? browsersLanguage())) });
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
        const next = nextModel(setModel((now) => now));
        return { model: next === "session" ? null : next };
      }),
    translationModel,
    turnTranslationModel: () =>
      turn(() => ({
        translationModel: nextTranslationModel(setTranslationModel((now) => now)),
      })),
    restore(answer) {
      restoreModels(answer);
      if (answer.scheme !== undefined) scheme.set(answer.scheme, { reason: "restore" });
      picked.pick(answer.language);
    },
    restoreModels,
    send,
    resend() {
      const language = picked.pick((now) => now);
      send({
        scheme: schemeKeptAs(scheme.get().value),
        ...(language !== undefined && { language }),
      });
    },
  };
}
