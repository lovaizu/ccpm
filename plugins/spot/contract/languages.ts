// The one list of the languages that spot shows and translates into.
import * as v from "../packages/valibot.js";

/** In the order that the header's button turns through them. */
export const LANGUAGES = ["en", "ja"] as const;

export type Language = (typeof LANGUAGES)[number];

export const PickedLanguage = (message: string) => v.picklist(LANGUAGES, message);
