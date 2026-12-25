// The form of what the user prefers of the page and its workers, and its check. The page, which
// reads it back, imports it too, so it uses only what JavaScript and the plugin's own files have.
import * as v from "../packages/valibot.js";
import { JsonObject, parsed } from "./message";
import { PickedModel } from "./translationModel";

const WIDTH =
  'the preferences "files" and "lane" must each be a width in pixels above 0, or left out';

const width = v.pipe(v.number(WIDTH), v.finite(WIDTH), v.gtValue(0, WIDTH));

const Preferences = JsonObject(
  {
    scheme: v.optional(
      v.picklist(
        ["system", "light", "dark"],
        'the preference "scheme" must be "system", "light", or "dark", or left out',
      ),
    ),
    language: v.optional(
      v.picklist(["en", "ja"], 'the preference "language" must be "en" or "ja", or left out'),
    ),
    /** In CSS pixels. */
    files: v.optional(width),
    filesHidden: v.optional(
      v.boolean('the preference "filesHidden" must be true or false, or left out'),
    ),
    /** In CSS pixels. */
    lane: v.optional(width),
    model: v.optional(
      v.picklist(
        ["opus", "sonnet", "haiku"],
        'the preference "model" must be "opus", "sonnet", or "haiku", or left out for the session\'s model',
      ),
    ),
    translationModel: v.optional(
      PickedModel('the preference "translationModel"', ", or left out until the user picks one"),
    ),
  },
  "preferences must be a JSON object",
);

export type Preferences = v.InferOutput<typeof Preferences>;

export function preferencesOf(value: unknown): Preferences {
  return parsed(Preferences, value);
}
