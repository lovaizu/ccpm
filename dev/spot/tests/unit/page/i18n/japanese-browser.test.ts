import "../browser";
import { expect, test } from "bun:test";

test("Given a browser in Japanese of Japan, when the page loads, then the document is named Japanese and the page's language is Japanese", async () => {
  Object.defineProperty(navigator, "language", { value: "ja-JP", configurable: true });
  const { language } = await import("../../../../src/i18n/language");
  expect([document.documentElement.lang, language()]).toEqual(["ja", "ja"]);
});
