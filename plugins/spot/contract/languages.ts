import * as v from "../packages/valibot.js";
import { eitherOf } from "./message";

export const LANGUAGES = ["en", "ja"] as const;

export type Language = (typeof LANGUAGES)[number];

export const PickedLanguage = (what: string, orElse = "") =>
  v.picklist(LANGUAGES, `${what} must be ${eitherOf(LANGUAGES)}${orElse}`);
