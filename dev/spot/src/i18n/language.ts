// Which language the page shows its words in: the one the user picked, or else the browser's,
// English where that's neither English nor Japanese; and each word of the page in that language, by
// @solid-primitives/i18n, from the message file of each language, en.ts and ja.ts.
import { flatten, translator } from "@solid-primitives/i18n";
import { createSignal } from "solid-js";
import en from "./en";
import ja from "./ja";

/** A language that the page shows its words in: English or Japanese. */
export type LanguageName = "en" | "ja";

/** The languages in the order that the header's button turns through them. */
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

/** Gives the language in use, tracked: the one the user picked, or else the browser's. */
export function language(): LanguageName {
  return picked() ?? browsersLanguage();
}

// The document names its language, so that a screen reader reads it, and the browser sets its
// text, in that language's voice and faces.
function nameDocument(name: LanguageName): void {
  if (typeof document !== "undefined") document.documentElement.lang = name;
}
nameDocument(browsersLanguage());

/**
 * Shows the page in `name`, or in the browser's language where it's undefined, as before the user
 * picks one. It keeps nothing: preferences.ts of state/ keeps what the user picks.
 */
export function setLanguage(name: LanguageName | undefined): void {
  setPicked(name);
  // From `name`, as the signal gives its value before the change until Solid flushes it.
  nameDocument(name ?? browsersLanguage());
}

/** Gives the language that the header's button turns to from `name`: the next of `LANGUAGES`. */
export function nextLanguage(name: LanguageName): LanguageName {
  return (
    LANGUAGES[(LANGUAGES.indexOf(name) + 1) % LANGUAGES.length] ??
    /* istanbul ignore next -- a remainder of the length is an index of the list */ "en"
  );
}

/**
 * Gives the word at `path` of the message files in the language in use, tracked, such as
 * `t("lane.clear")`, calling a word that names something with what follows `path`, such as
 * `t("place.line", 5)`. A path that no message file holds fails the type check.
 */
export const t = translator(() => DICTIONARIES[language()]);
