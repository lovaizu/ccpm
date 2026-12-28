import * as v from "../packages/valibot.js";
import { JsonObject, parsed } from "./message";

export const WORKER_MODELS = ["opus", "sonnet", "haiku"] as const;

export const WorkerModel = v.picklist(WORKER_MODELS);

export type WorkerModel = v.InferOutput<typeof WorkerModel>;

export type ModelName = "session" | WorkerModel;

const MODELS: readonly [ModelName, ...ModelName[]] = ["session", ...WORKER_MODELS];

const ModelAnswer = JsonObject({ model: v.optional(WorkerModel) });

export function modelAnswerOf(value: unknown): v.InferOutput<typeof ModelAnswer> {
  return parsed(ModelAnswer, value);
}

export const TRANSLATION_MODELS = ["sonnet", "haiku"] as const;

export type TranslationModel = (typeof TRANSLATION_MODELS)[number];

export const MODEL_UNTIL_PICKED: TranslationModel = "sonnet";

export const MODEL_OF_NAMES: TranslationModel = "sonnet";

type Traits = { name: string; passagesAfterFirst: "short" | "long" };

export const MODEL_TRAITS: Readonly<Record<TranslationModel, Traits>> = {
  sonnet: { name: "Sonnet", passagesAfterFirst: "long" },
  haiku: { name: "Haiku", passagesAfterFirst: "short" },
};

const IN_WORDS = TRANSLATION_MODELS.map((model) => `"${model}"`).join(" or ");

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
