import { beforeEach, expect, test } from "bun:test";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Unreadable } from "../../../../../plugins/spot/server/kept";
import { WrongMessage } from "../../../../../plugins/spot/server/message";
import {
  preferencesOf,
  readPreferences,
  writePreferences,
} from "../../../../../plugins/spot/server/preferences";
import { newFolder } from "../folders";
import { thrown } from "../thrown";

let folder: string;
beforeEach(() => {
  folder = newFolder();
});

test("Given every preference, when preferencesOf reads them, then it gives each", () => {
  expect(
    preferencesOf({
      scheme: "dark",
      language: "ja",
      files: 240,
      lane: 320.5,
      model: "sonnet",
      extra: 1,
    }),
  ).toEqual({ scheme: "dark", language: "ja", files: 240, lane: 320.5, model: "sonnet" });
});

test("Given the workers' model haiku, when preferencesOf reads it, then it gives haiku", () => {
  expect(preferencesOf({ model: "haiku" })).toEqual({ model: "haiku" });
});

test("Given the workers' model named by a full id, when preferencesOf reads it, then it refuses, naming the aliases and the session's model", () => {
  expect(thrown(() => preferencesOf({ model: "claude-opus-5-5" }))).toEqual({
    type: WrongMessage,
    message:
      'the preference "model" must be "opus", "sonnet", or "haiku", or left out for the session\'s model, not "claude-opus-5-5"',
  });
});

test("Given no preference, when preferencesOf reads them, then it gives none", () => {
  expect(preferencesOf({})).toEqual({});
});

test("Given a list, when preferencesOf reads it, then it refuses, naming an object", () => {
  expect(thrown(() => preferencesOf([]))).toEqual({
    type: WrongMessage,
    message: "preferences must be a JSON object, not []",
  });
});

test("Given the scheme sepia, when preferencesOf reads it, then it refuses, naming the schemes", () => {
  expect(thrown(() => preferencesOf({ scheme: "sepia" }))).toEqual({
    type: WrongMessage,
    message:
      'the preference "scheme" must be "system", "light", or "dark", or left out, not "sepia"',
  });
});

test("Given the language fr, when preferencesOf reads it, then it refuses, naming the languages", () => {
  expect(thrown(() => preferencesOf({ language: "fr" }))).toEqual({
    type: WrongMessage,
    message: 'the preference "language" must be "en" or "ja", or left out, not "fr"',
  });
});

const WIDTHS =
  'the preferences "files" and "lane" must each be a width in pixels above 0, or left out';

test("Given a width of 0 for the files, when preferencesOf reads it, then it refuses, naming the widths", () => {
  expect(thrown(() => preferencesOf({ files: 0 }))).toEqual({
    type: WrongMessage,
    message: `${WIDTHS}, not 0`,
  });
});

test("Given an endless width for the lane, when preferencesOf reads it, then it refuses, naming the widths", () => {
  expect(thrown(() => preferencesOf({ lane: Infinity }))).toEqual({
    type: WrongMessage,
    message: `${WIDTHS}, not Infinity`,
  });
});

test("Given a width as text for the lane, when preferencesOf reads it, then it refuses, naming the widths", () => {
  expect(thrown(() => preferencesOf({ lane: "300" }))).toEqual({
    type: WrongMessage,
    message: `${WIDTHS}, not "300"`,
  });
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
