import "../browser";
import { expect, test } from "bun:test";
import { browsersLanguage } from "../../../../src/i18n/words";

test("US7. Given a browser in Japanese of Japan, when its language is asked, then it is Japanese", () => {
  Object.defineProperty(navigator, "language", { value: "ja-JP", configurable: true });
  expect(browsersLanguage()).toBe("ja");
});
