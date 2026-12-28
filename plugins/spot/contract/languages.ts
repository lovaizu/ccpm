import * as v from "../packages/valibot.js";

export const LANGUAGES = ["en", "ja"] as const;

export type Language = (typeof LANGUAGES)[number];

export const PickedLanguage = (message: string) => v.picklist(LANGUAGES, message);
