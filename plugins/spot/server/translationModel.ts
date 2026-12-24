// Which models translate, which of them does what until the user picks, and all in which one differs
// from another. The page and the mod import it, so it uses only what JavaScript and the plugin's own
// files have.
import * as v from "../packages/valibot.js";

export const TRANSLATION_MODELS = ["sonnet", "haiku"] as const;

export type TranslationModel = (typeof TRANSLATION_MODELS)[number];

export const MODEL_UNTIL_PICKED: TranslationModel = "sonnet";

// Whichever model translates, as Haiku's names came later than Sonnet's in the trials of 2026-12-24.
export const MODEL_OF_NAMES: TranslationModel = "sonnet";

type Traits = { name: string; passagesAfterFirst: "short" | "long" };

// Each passage reads the whole file from the API's cache, which costs little by Haiku and more by
// Sonnet, while short ones side by side end sooner.
export const MODEL_TRAITS: Readonly<Record<TranslationModel, Traits>> = {
  sonnet: { name: "Sonnet", passagesAfterFirst: "long" },
  haiku: { name: "Haiku", passagesAfterFirst: "short" },
};

const IN_WORDS = TRANSLATION_MODELS.map((model) => `"${model}"`).join(" or ");

/** A refusal opens with `what` and ends with `orElse`. */
export const PickedModel = (what: string, orElse = "") =>
  v.picklist(TRANSLATION_MODELS, `${what} must be ${IN_WORDS}${orElse}`);
