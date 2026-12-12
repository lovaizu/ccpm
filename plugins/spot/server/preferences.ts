// What spot keeps of the user's preferences in its data folder, the same in every repository, and
// its form on disk, preferences.json.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import * as v from "../packages/valibot.js";
import { readKept, writeKept } from "./kept";
import { JsonObject, parsed } from "./message";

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
    /** In CSS pixels. */
    lane: v.optional(width),
    model: v.optional(
      v.picklist(
        ["opus", "sonnet", "haiku"],
        'the preference "model" must be "opus", "sonnet", or "haiku", or left out for the session\'s model',
      ),
    ),
  },
  "preferences must be a JSON object",
);

export type Preferences = v.InferOutput<typeof Preferences>;

export function preferencesOf(value: unknown): Preferences {
  return parsed(Preferences, value);
}

function fileOf(data: string): string {
  return join(data, "preferences.json");
}

export function readPreferences(data: string): Preferences {
  return readKept(fileOf(data), preferencesOf) ?? {};
}

export function writePreferences(data: string, preferences: Preferences): void {
  mkdirSync(data, { recursive: true });
  writeKept(fileOf(data), preferences);
}
