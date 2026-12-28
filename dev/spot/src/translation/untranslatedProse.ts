import type { Language } from "../../../../plugins/spot/contract/languages";
import { writtenIn } from "../i18n/written";

const WORD = "(?<![A-Za-z0-9]['’-]?)[A-Za-z][a-z'’-]*(?!['’-]?[A-Za-z0-9])[,;:.]?";
const FOUR_WORDS = new RegExp(`${WORD}(?: ${WORD}){3,}`, "g");
const WORDS_OF_SENTENCES =
  /\b(?:the|an?|to|that|this|these|those|which|its?|are|be|on|than|then|they|their|who|when|has|have|so|you|your|no)\b/i;

const SIX_LETTERS = /(?=[ァ-ヾ一-鿿、。]*[ぁ-ゖ])[ぁ-ゖァ-ヾ一-鿿、。]{6,}/;

const HOLDS_SENTENCE: Readonly<Record<Language, (line: string) => boolean>> = {
  en: (line) => (line.match(FOUR_WORDS) ?? []).some((words) => WORDS_OF_SENTENCES.test(words)),
  ja: (line) => SIX_LETTERS.test(line),
};

export function readsAsForeignProse(text: string, language: Language): boolean {
  const written = writtenIn([text]);
  return written !== undefined && written !== language && HOLDS_SENTENCE[written](text);
}

export function isGivenBackUntranslated(
  asked: string,
  translation: string,
  language: Language,
): boolean {
  const given = translation.trim();
  return asked.includes(given) && readsAsForeignProse(given, language);
}
