// What is kept of what the user prefers of the page and its workers, and how a change of it reads.
import * as v from "../packages/valibot.js";
import { PickedLanguage } from "./languages";
import { JsonObject, parsed } from "./message";
import { PickedModel, WORKER_MODELS } from "./models";

/** In the order that the header's button turns through them. */
export const SCHEMES = ["system", "light", "dark"] as const;

export type Scheme = (typeof SCHEMES)[number];

export function nextScheme(scheme: Scheme): Scheme {
  return SCHEMES[SCHEMES.indexOf(scheme) + 1] ?? SCHEMES[0];
}

const WIDTH =
  'the preferences "files" and "lane" must each be a width in pixels above 0, or left out';

const width = v.pipe(v.number(WIDTH), v.finite(WIDTH), v.gtValue(0, WIDTH));

const FIELDS = {
  scheme: v.picklist(
    SCHEMES,
    'the preference "scheme" must be "system", "light", or "dark", or left out',
  ),
  language: PickedLanguage('the preference "language" must be "en" or "ja", or left out'),
  /** In CSS pixels. */
  files: width,
  filesHidden: v.boolean('the preference "filesHidden" must be true or false, or left out'),
  /** In CSS pixels. */
  lane: width,
  model: v.picklist(
    WORKER_MODELS,
    'the preference "model" must be "opus", "sonnet", or "haiku", or left out for the session\'s model',
  ),
  translationModel: PickedModel(
    'the preference "translationModel"',
    ", or left out until the user picks one",
  ),
};

const NOT_OBJECT = "preferences must be a JSON object";

const Preferences = JsonObject(
  {
    scheme: v.optional(FIELDS.scheme),
    language: v.optional(FIELDS.language),
    files: v.optional(FIELDS.files),
    filesHidden: v.optional(FIELDS.filesHidden),
    lane: v.optional(FIELDS.lane),
    model: v.optional(FIELDS.model),
    translationModel: v.optional(FIELDS.translationModel),
  },
  NOT_OBJECT,
);

export type Preferences = v.InferOutput<typeof Preferences>;

export function preferencesOf(value: unknown): Preferences {
  return parsed(Preferences, value);
}

const change = <TSchema extends v.GenericSchema>(field: TSchema) => v.optional(v.nullable(field));

/** A field left out stays as it's kept, and `null` takes it away. */
const PreferencesChange = JsonObject(
  {
    scheme: change(FIELDS.scheme),
    language: change(FIELDS.language),
    files: change(FIELDS.files),
    filesHidden: change(FIELDS.filesHidden),
    lane: change(FIELDS.lane),
    model: change(FIELDS.model),
    translationModel: change(FIELDS.translationModel),
  },
  NOT_OBJECT,
);

export type PreferencesChange = v.InferOutput<typeof PreferencesChange>;

export function preferencesChangeOf(value: unknown): PreferencesChange {
  return parsed(PreferencesChange, value);
}
