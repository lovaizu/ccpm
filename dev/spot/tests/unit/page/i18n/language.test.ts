import "../browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import en from "../../../../src/i18n/en";
import ja from "../../../../src/i18n/ja";
import { words } from "../../../../src/features/kinds/html/words";
import {
  language,
  LANGUAGE_NAMES,
  LANGUAGES,
  nextLanguage,
  setLanguage,
  t,
  wordsOf,
} from "../../../../src/i18n/language";

test("Given a browser in English, when the page loads, then the document is named English and the page's language is English", () => {
  expect([document.documentElement.lang, language()]).toEqual(["en", "en"]);
});

test("Given the languages, when they're listed, then they're English then Japanese, each named in itself", () => {
  expect([LANGUAGES, LANGUAGE_NAMES]).toEqual([["en", "ja"], { en: "English", ja: "日本語" }]);
});

test("Given English, when the next language is asked, then it is Japanese, and after Japanese English", () => {
  expect([nextLanguage("en"), nextLanguage("ja")]).toEqual(["ja", "en"]);
});

test("Given the user picks Japanese, when the page shows a word, then it is the Japanese word, and the document is named Japanese", () => {
  setLanguage("ja");
  flush();
  const shown = [language(), t("lane.clear"), t("place.line", 5), document.documentElement.lang];
  setLanguage(undefined);
  flush();
  expect(shown).toEqual(["ja", ja.lane.clear, ja.place.line(5), "ja"]);
});

test("Given the user's pick let go, when the page shows a word, then it is the browser's language's", () => {
  setLanguage("ja");
  flush();
  setLanguage(undefined);
  flush();
  expect([language(), t("lane.clear"), document.documentElement.lang]).toEqual([
    "en",
    en.lane.clear,
    "en",
  ]);
});

test("Given the Japanese words, when their keys are listed, then they are the English words' keys", () => {
  const keys = (words: object): string[] =>
    Object.entries(words).flatMap(([key, value]: [string, unknown]) =>
      typeof value === "object" && value !== null
        ? keys(value).map((inner) => `${key}.${inner}`)
        : [key],
    );
  expect(keys(ja)).toEqual(keys(en));
});

test.todo("Given a kind's own words, when the page shows one in Japanese and then in English, then it is the word of each language in turn", () => {
  const say = wordsOf(words);
  setLanguage("ja");
  flush();
  const inJapanese = say("point");
  setLanguage("en");
  flush();
  const inEnglish = say("point");
  setLanguage(undefined);
  flush();
  expect([inJapanese, inEnglish]).toEqual([words.ja.point, words.en.point]);
});
