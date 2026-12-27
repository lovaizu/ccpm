// The one list of models that do spot's work, with the traits of each.
import * as v from "../packages/valibot.js";
import { JsonObject, parsed } from "./message";

/** Those that a worker runs on in place of the session's model. */
export const WORKER_MODELS = ["opus", "sonnet", "haiku"] as const;

export const WorkerModel = v.picklist(WORKER_MODELS);

export type WorkerModel = v.InferOutput<typeof WorkerModel>;

/** `session` is the session's own model, which no preference names. */
export type ModelName = "session" | WorkerModel;

const MODELS: readonly [ModelName, ...ModelName[]] = ["session", ...WORKER_MODELS];

/** The server's answer to the mod's ask of the workers' model. */
const ModelAnswer = JsonObject({ model: v.optional(WorkerModel) });

export function modelAnswerOf(value: unknown): v.InferOutput<typeof ModelAnswer> {
  return parsed(ModelAnswer, value);
}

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

function nextOf<T>(all: readonly [T, ...T[]], one: T): T {
  return all[all.indexOf(one) + 1] ?? all[0];
}

export function nextModel(name: ModelName): ModelName {
  return nextOf(MODELS, name);
}

export function nextTranslationModel(model: TranslationModel): TranslationModel {
  return nextOf<TranslationModel>(TRANSLATION_MODELS, model);
}
