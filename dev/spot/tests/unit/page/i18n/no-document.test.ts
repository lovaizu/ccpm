import { expect, test } from "bun:test";
import { browsersLanguage, makeWords } from "../../../../src/i18n/words";

test("US7. Given no browser, as where the page renders ahead of one, when the browser's language is asked, then it is English, and the words are English", () => {
  Object.defineProperty(globalThis, "navigator", { value: undefined, configurable: true });
  const t = makeWords(browsersLanguage);
  expect([typeof document, browsersLanguage(), t("lane.cancel")]).toEqual([
    "undefined",
    "en",
    "Cancel",
  ]);
});
