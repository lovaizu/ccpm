// Which language the page's words are in: the one the user picked, or else the browser's, English
// where that's neither English nor Japanese.
import { type BaseRecordDict, flatten, translator, type Translator } from "@solid-primitives/i18n";
import { type Accessor, createContext, useContext } from "solid-js";
import { type Language, LANGUAGES } from "../../../../plugins/spot/contract/languages";
import en from "./en";
import ja from "./ja";

/** Each language named in itself, as a reader who doesn't read the page's language finds theirs. */
export const LANGUAGE_NAMES: Readonly<Record<Language, string>> = {
  en: "English",
  ja: "日本語",
};

const DICTIONARIES = { en: flatten(en), ja: flatten(ja) };

// The browser's first language, by its primary subtag, such as `ja` of `ja-JP`, or English where
// it's neither, as in the prerender, which has no browser.
export function browsersLanguage(): Language {
  const tag = typeof navigator === "undefined" ? "" : navigator.language;
  return tag.split("-")[0]?.toLowerCase() === "ja" ? "ja" : "en";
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

/** Called where a component runs; a function outside one takes the words as an argument. */
export function useWords(): Words {
  return makeWords(useContext(LanguageContext));
}

/** So that a kind's own words lie in its folder, which the dictionaries here import none of. */
export function useWordsOf<W extends BaseRecordDict>(
  words: Readonly<Record<Language, W>>,
): Translator<W> {
  const language = useContext(LanguageContext);
  return translator(() => words[language()]);
}

/** `why` is a function, so that the reason follows a switch of the language. */
export class Unshown extends Error {
  readonly why: () => string;
  constructor(why: () => string) {
    super(why());
    this.why = why;
  }
}
