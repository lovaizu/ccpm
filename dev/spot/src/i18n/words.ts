import { type BaseRecordDict, flatten, translator, type Translator } from "@solid-primitives/i18n";
import { type Accessor, createContext, useContext } from "solid-js";
import { type Language, LANGUAGES } from "../../../../plugins/spot/contract/languages";
import en from "./en";
import ja from "./ja";

export const LANGUAGE_NAMES: Readonly<Record<Language, string>> = {
  en: "English",
  ja: "日本語",
};

const DICTIONARIES = { en: flatten(en), ja: flatten(ja) };

export function browsersLanguage(): Language {
  const tag = typeof navigator === "undefined" ? "" : navigator.language;
  const primary = tag.split("-")[0]?.toLowerCase();
  return LANGUAGES.find((language) => language === primary) ?? "en";
}

export function nextLanguage(name: Language): Language {
  return (
    LANGUAGES[(LANGUAGES.indexOf(name) + 1) % LANGUAGES.length] ??
    /* istanbul ignore next -- a remainder of the length is an index of the list */ "en"
  );
}

export function makeWords(language: Accessor<Language>) {
  return translator(() => DICTIONARIES[language()]);
}

export type Words = ReturnType<typeof makeWords>;

export const LanguageContext = createContext<Accessor<Language>>();

export function useWords(): Words {
  return makeWords(useContext(LanguageContext));
}

export function useWordsOf<W extends BaseRecordDict>(
  words: Readonly<Record<Language, W>>,
): Translator<W> {
  const language = useContext(LanguageContext);
  return translator(() => words[language()]);
}

export class Unshown extends Error {
  readonly why: () => string;
  constructor(why: () => string) {
    super(why());
    this.why = why;
  }
}
