// The cases of hooks/words.ts, run by `bun test`.
import { expect, test } from "bun:test";
import { languageOf, wordsIn, wordsOf } from "../../../../plugins/pair/hooks/words";
import { fakeEngine } from "./fake";

test('Given the values "日本語", "Japanese", "japanese", "ja", and "ja-JP", when languageOf reads each, then each is "ja"', () => {
  for (const value of ["日本語", "Japanese", "japanese", "ja", "ja-JP"]) {
    expect(languageOf(value)).toBe("ja");
  }
});

test('Given the values "English", "français", "", a number, and none, when languageOf reads each, then each is "en"', () => {
  for (const value of ["English", "français", "", 3, undefined, null]) {
    expect(languageOf(value)).toBe("en");
  }
});

test('Given the setting "日本語" and then none, when wordsOf reads the engine, then the first gives the Japanese words and the second the English', async () => {
  const fake = fakeEngine();
  fake.language = "日本語";
  expect(await wordsOf(fake.engine)).toBe(wordsIn("ja"));
  fake.language = undefined;
  expect(await wordsOf(fake.engine)).toBe(wordsIn("en"));
});

test("Given each of the five stages, when the Japanese and the English words are read, then no stage reads as the mark of another and each has its own word in both", () => {
  for (const language of ["ja", "en"] as const) {
    const stages = Object.values(wordsIn(language).stage);
    expect(new Set(stages).size).toBe(5);
  }
});
