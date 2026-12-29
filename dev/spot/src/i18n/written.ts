import type { Language } from "../../../../plugins/spot/contract/languages";

const JAPANESE = /[぀-ヿ一-鿿]/gu;
const ENGLISH = /[A-Za-z]+/g;

export function writtenIn(texts: readonly string[]): Language | undefined {
  const text = texts.join("\n");
  const japanese = text.match(JAPANESE)?.length ?? 0;
  const english = text.match(ENGLISH)?.length ?? 0;
  if (japanese === 0 && english === 0) return undefined;
  return japanese > english ? "ja" : "en";
}
