// What spot keeps of the user's preferences in its data folder, the same in every repository, and
// its form on disk, preferences.json.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { readKept, writeKept } from "./kept";
import { isObject, WrongMessage } from "./message";

/**
 * The user's preferences, each left out until they choose it: the color scheme, the language of the
 * page's words, the widths of the file tree, `files`, and of the lane, `lane`, in CSS pixels, and
 * the workers' model, by its alias, left out for the session's.
 */
export type Preferences = {
  scheme?: "system" | "light" | "dark";
  language?: "en" | "ja";
  files?: number;
  lane?: number;
  model?: "opus" | "sonnet" | "haiku";
};

const SCHEMES: readonly unknown[] = ["system", "light", "dark"] satisfies Preferences["scheme"][];

const LANGUAGES: readonly unknown[] = ["en", "ja"] satisfies Preferences["language"][];

const MODELS: readonly unknown[] = ["opus", "sonnet", "haiku"] satisfies Preferences["model"][];

function isScheme(value: unknown): value is Preferences["scheme"] {
  return SCHEMES.includes(value);
}

function isLanguage(value: unknown): value is Preferences["language"] {
  return LANGUAGES.includes(value);
}

function isModel(value: unknown): value is Preferences["model"] {
  return MODELS.includes(value);
}

function isWidth(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

/**
 * Gives the preferences of a JSON value, `{ "scheme"?: "system" | "light" | "dark", "language"?:
 * "en" | "ja", "files"?: <pixels>, "lane"?: <pixels>, "model"?: "opus" | "sonnet" | "haiku" }`, as
 * the page sends them. Throws WrongMessage, naming what it accepts, for any other.
 */
export function preferencesOf(value: unknown): Preferences {
  if (!isObject(value)) throw new WrongMessage("preferences must be a JSON object");
  const { scheme, language, files, lane, model } = value;
  if (scheme !== undefined && !isScheme(scheme)) {
    throw new WrongMessage(
      'the preference "scheme" must be "system", "light", or "dark", or left out',
    );
  }
  if (language !== undefined && !isLanguage(language)) {
    throw new WrongMessage('the preference "language" must be "en" or "ja", or left out');
  }
  if ((files !== undefined && !isWidth(files)) || (lane !== undefined && !isWidth(lane))) {
    throw new WrongMessage(
      'the preferences "files" and "lane" must each be a width in pixels above 0, or left out',
    );
  }
  if (model !== undefined && !isModel(model)) {
    throw new WrongMessage(
      'the preference "model" must be "opus", "sonnet", or "haiku", or left out for the session\'s model',
    );
  }
  return {
    ...(scheme !== undefined && { scheme }),
    ...(language !== undefined && { language }),
    ...(files !== undefined && { files }),
    ...(lane !== undefined && { lane }),
    ...(model !== undefined && { model }),
  };
}

function fileOf(data: string): string {
  return join(data, "preferences.json");
}

/**
 * Gives the preferences kept in spot's data folder `data`, or none where none are kept. Throws
 * Unreadable of kept.ts, naming the file and what to do, where they can't be read.
 */
export function readPreferences(data: string): Preferences {
  return readKept(fileOf(data), preferencesOf) ?? {};
}

/** Keeps `preferences` in spot's data folder `data`, in place of what it held. */
export function writePreferences(data: string, preferences: Preferences): void {
  mkdirSync(data, { recursive: true });
  writeKept(fileOf(data), preferences);
}
