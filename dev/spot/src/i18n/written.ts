// Which language a text is written in, English or Japanese, by its letters: a Japanese character
// counts as much as an English word, as a sentence in Japanese takes several characters where one
// in English takes as many words, so that a word in English among Japanese, or the other way
// round, leaves the language of the whole as it is.
import type { Language } from "../../../../plugins/spot/contract/languages";

// A character of Japanese: a kana, or a kanji of CJK's unified ideographs.
const JAPANESE = /[぀-ヿ一-鿿]/gu;
const ENGLISH = /[A-Za-z]+/g;

export function writtenIn(texts: readonly string[]): Language | undefined {
  const text = texts.join("\n");
  const japanese = text.match(JAPANESE)?.length ?? 0;
  const english = text.match(ENGLISH)?.length ?? 0;
  if (japanese === 0 && english === 0) return undefined;
  return japanese > english ? "ja" : "en";
}
