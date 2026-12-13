import { beforeEach, expect, test } from "bun:test";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readPreferences, writePreferences } from "../../../../../plugins/spot/server/data";
import { Unreadable } from "../../../../../plugins/spot/server/kept";
import { newFolder } from "../folders";
import { thrown } from "../thrown";

let folder: string;
beforeEach(() => {
  folder = newFolder();
});

test("Given a data folder with no preferences.json, when readPreferences reads it, then it gives none", () => {
  expect(readPreferences(folder)).toEqual({});
});

test("Given preferences written to a data folder not yet made, when readPreferences reads it, then it gives them back", () => {
  const data = join(folder, "data", "spot");
  writePreferences(data, { scheme: "light", files: 200 });
  expect(readPreferences(data)).toEqual({ scheme: "light", files: 200 });
});

test("Given preferences written, when preferences.json is read, then it holds them as indented JSON", () => {
  writePreferences(folder, { language: "en" });
  expect(readFileSync(join(folder, "preferences.json"), "utf8")).toBe('{\n  "language": "en"\n}\n');
});

test("Given a preferences.json with a wrong scheme, when readPreferences reads it, then it refuses as Unreadable, naming the file and the fix", () => {
  const file = join(folder, "preferences.json");
  writeFileSync(file, '{"scheme":"sepia"}');
  expect(thrown(() => readPreferences(folder))).toEqual({
    type: Unreadable,
    message: `${file} can't be read: the preference "scheme" must be "system", "light", or "dark", or left out, not "sepia". Fix the file or remove it, then run /spot:up again`,
  });
});
