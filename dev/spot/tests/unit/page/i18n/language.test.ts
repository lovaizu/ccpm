import "../browser";
import { expect, test } from "bun:test";
import { createRoot, createSignal, flush } from "solid-js";
import en from "../../../../src/i18n/en";
import ja from "../../../../src/i18n/ja";
import {
  browsersLanguage,
  LANGUAGE_NAMES,
  makeWords,
  nextLanguage,
  useWordsOf,
  LanguageContext,
} from "../../../../src/i18n/words";
import { createComponent, render } from "@solidjs/web";
import { type Language, LANGUAGES } from "../../../../../../plugins/spot/contract/languages";

test("US7. Given a browser in English, when its language is asked, then it is English", () => {
  expect(browsersLanguage()).toBe("en");
});

test("Given the languages, when they're listed, then they're English then Japanese, each named in itself", () => {
  expect([LANGUAGES, LANGUAGE_NAMES]).toEqual([["en", "ja"], { en: "English", ja: "日本語" }]);
});

test("Given English, when the next language is asked, then it is Japanese, and after Japanese English", () => {
  expect([nextLanguage("en"), nextLanguage("ja")]).toEqual(["ja", "en"]);
});

test("Given words made of a language, when the language changes, then they're the new language's", () => {
  const [language, setLanguage] = createRoot(() => createSignal<Language>("en"));
  const t = makeWords(language);
  const first = [t("lane.clear"), t("place.line", 5)];
  setLanguage("ja");
  flush();
  expect([first, t("lane.clear"), t("place.line", 5)]).toEqual([
    [en.lane.clear, en.place.line(5)],
    ja.lane.clear,
    ja.place.line(5),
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

test("Given a kind's own words, when the page shows one in Japanese and then in English, then it is the word of each language in turn", () => {
  const words = { en: { close: "Close" }, ja: { close: "閉じる" } };
  const [language, setLanguage] = createRoot(() => createSignal<Language>("ja"));
  let say = () => "";
  const dispose = render(
    () =>
      createComponent(LanguageContext, {
        value: language,
        get children() {
          const own = useWordsOf(words);
          say = () => own("close") ?? "";
          return null;
        },
      }),
    document.createElement("div"),
  );
  const inJapanese = say();
  setLanguage("en");
  flush();
  const inEnglish = say();
  dispose();
  expect([inJapanese, inEnglish]).toEqual(["閉じる", "Close"]);
});
