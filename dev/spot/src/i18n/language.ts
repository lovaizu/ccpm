// Which language the page shows its words in: the one the user picked, or else the browser's,
// English where that's neither English nor Japanese.
import { type BaseRecordDict, flatten, translator, type Translator } from "@solid-primitives/i18n";
import { createSignal } from "solid-js";
import en from "./en";
import ja from "./ja";

export type LanguageName = "en" | "ja";

/** In the order that the header's button turns through them. */
export const LANGUAGES: readonly LanguageName[] = ["en", "ja"];

/** Each language named in itself, as a reader who doesn't read the page's language finds theirs. */
export const LANGUAGE_NAMES: Readonly<Record<LanguageName, string>> = {
  en: "English",
  ja: "日本語",
};

const DICTIONARIES = { en: flatten(en), ja: flatten(ja) };

// The browser's first language, by its primary subtag, such as `ja` of `ja-JP`, or English where
// it's neither, as in the prerender, which has no browser.
function browsersLanguage(): LanguageName {
  const tag = typeof navigator === "undefined" ? "" : navigator.language;
  return tag.split("-")[0]?.toLowerCase() === "ja" ? "ja" : "en";
}

const [picked, setPicked] = createSignal<LanguageName | undefined>(undefined);

export function pickedLanguage(): LanguageName | undefined {
  return picked();
}

export function language(): LanguageName {
  return picked() ?? browsersLanguage();
}

// The document names its language, so that a screen reader reads it, and the browser sets its
// text, in that language's voice and faces.
function nameDocument(name: LanguageName): void {
  if (typeof document !== "undefined") document.documentElement.lang = name;
}
nameDocument(browsersLanguage());

/** It keeps nothing, as preferences.ts of state/ keeps the record of what the user picks. */
export function setLanguage(name: LanguageName | undefined): void {
  setPicked(name);
  // From `name`, as the signal gives its value before the change until Solid flushes it.
  nameDocument(name ?? browsersLanguage());
}

export function nextLanguage(name: LanguageName): LanguageName {
  return (
    LANGUAGES[(LANGUAGES.indexOf(name) + 1) % LANGUAGES.length] ??
    /* istanbul ignore next -- a remainder of the length is an index of the list */ "en"
  );
}

export const t = translator(() => DICTIONARIES[language()]);

/** So that a kind's own words lie in its folder, which the dictionaries here import none of. */
export function wordsOf<W extends BaseRecordDict>(
  _words: Readonly<Record<LanguageName, W>>,
): Translator<W> {
  throw new Error("TODO(rn@ccpm): wordsOf, the kind's words in the page's language");
}
