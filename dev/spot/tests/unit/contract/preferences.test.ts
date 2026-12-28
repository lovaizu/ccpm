import { expect, test } from "bun:test";
import { WrongMessage } from "../../../../../plugins/spot/contract/message";
import {
  nextScheme,
  preferencesChangeOf,
  preferencesOf,
} from "../../../../../plugins/spot/contract/preferences";
import { thrown } from "../thrown";

test("Given every preference, when preferencesOf reads them, then it gives each", () => {
  expect(
    preferencesOf({
      scheme: "dark",
      language: "ja",
      files: 240,
      filesHidden: true,
      lane: 320.5,
      model: "sonnet",
      translationModel: "haiku",
      extra: 1,
    }),
  ).toEqual({
    scheme: "dark",
    language: "ja",
    files: 240,
    filesHidden: true,
    lane: 320.5,
    model: "sonnet",
    translationModel: "haiku",
  });
});

test("Given the workers' model haiku, when preferencesOf reads it, then it gives haiku", () => {
  expect(preferencesOf({ model: "haiku" })).toEqual({ model: "haiku" });
});

test("US12. Given the workers' model named by a full id, when preferencesOf reads it, then it refuses, naming the aliases and the session's model", () => {
  expect(thrown(() => preferencesOf({ model: "claude-opus-5-5" }))).toEqual({
    type: WrongMessage,
    message:
      'the preference "model" must be "opus", "sonnet", or "haiku", or left out for the session\'s model, not "claude-opus-5-5"',
  });
});

test("Given no preference, when preferencesOf reads them, then it gives none", () => {
  expect(preferencesOf({})).toEqual({});
});

test("Given yes for whether the files are hidden, when preferencesOf reads it, then it refuses, naming true and false", () => {
  expect(thrown(() => preferencesOf({ filesHidden: "yes" }))).toEqual({
    type: WrongMessage,
    message: 'the preference "filesHidden" must be true or false, or left out, not "yes"',
  });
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

test("Given each scheme, when the next is asked, then Light follows System, Dark follows Light, and System follows Dark", () => {
  expect([nextScheme("system"), nextScheme("light"), nextScheme("dark")]).toEqual([
    "light",
    "dark",
    "system",
  ]);
});

test("Given a change of one preference alone, when preferencesChangeOf reads it, then it gives that preference alone", () => {
  expect(preferencesChangeOf({ lane: 320 })).toEqual({ lane: 320 });
});

test("Given a change that takes a preference away, when preferencesChangeOf reads it, then it gives null for it", () => {
  expect(preferencesChangeOf({ model: null })).toEqual({ model: null });
});

test("Given a change of a width of 0, when preferencesChangeOf reads it, then it refuses, naming the widths' form", () => {
  expect(thrown(() => preferencesChangeOf({ lane: 0 }))).toEqual({
    type: WrongMessage,
    message:
      'the preferences "files" and "lane" must each be a width in pixels above 0, or left out, not 0',
  });
});
