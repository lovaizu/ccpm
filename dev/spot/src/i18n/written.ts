// Which language a text is written in, English or Japanese, by its letters: a Japanese character
// counts as much as an English word, as a sentence in Japanese takes several characters where one
// in English takes as many words, so that a word in English among Japanese, or the other way
// round, leaves the language of the whole as it is.
import type { LanguageName } from "./language";

// A character of Japanese: a kana, or a kanji of CJK's unified ideographs.
const JAPANESE = /[぀-ヿ一-鿿]/gu;
// A word of English: a run of Latin letters.
const ENGLISH = /[A-Za-z]+/g;

/**
 * Gives the language that `texts`, each a block of prose as it reads, are written in together:
 * Japanese where their Japanese characters outnumber their English words, English where they don't,
 * or undefined where they hold neither, as a text of numbers and signs alone.
 */
export function writtenIn(texts: string[]): LanguageName | undefined {
  const text = texts.join("\n");
  const japanese = text.match(JAPANESE)?.length ?? 0;
  const english = text.match(ENGLISH)?.length ?? 0;
  if (japanese === 0 && english === 0) return undefined;
  return japanese > english ? "ja" : "en";
}
