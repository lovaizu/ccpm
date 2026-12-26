import "../browser";
import { expect, test } from "bun:test";
import { readsAsForeignProse } from "../../../../src/translation/untranslatedProse";

test.each([
  ["a wrapped line of Markdown", "ja" as const, "goes at once, and the others wait for", true],
  ["a comment beside code", "ja" as const, "run(limit); // Stops once the limit is met.", true],
  ["a loop", "ja" as const, "for (const line of lines) if (line in seen) continue;", false],
  [
    "a declaration",
    "ja" as const,
    "export default async function passageOf(): Promise<void> {",
    false,
  ],
  ["a name that ends in capitals", "ja" as const, "in ARIA Authoring Practices Guide", false],
  ["a line of marks", "ja" as const, "| --- | --- |", false],
  ["prose in the page's language", "ja" as const, "// 上限まで一度だけ回します。", false],
  ["a comment in Japanese", "en" as const, "run(limit); // 上限まで一度だけ回します。", true],
  ["a short label in Japanese", "en" as const, 'write: "回答",', false],
])(
  "Given %s, when it's read on a page in the language %s, then whether it's prose to translate is told",
  (_, language, line, isProse) => {
    expect(readsAsForeignProse(line, language)).toBe(isProse);
  },
);
