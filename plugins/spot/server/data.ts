// What spot keeps of the user's preferences in its data folder, the same in every repository, and
// its form on disk, preferences.json.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { readKept, writeKept } from "./kept";
import { preferencesOf, type Preferences } from "../contract/preferences";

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
