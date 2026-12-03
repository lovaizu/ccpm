import { expect, test } from "bun:test";
import { flush } from "solid-js";

test("Given no browser, as where the page renders ahead of one, when the language is picked and let go, then words follow it, English after, and nothing else is touched", async () => {
  Object.defineProperty(globalThis, "navigator", { value: undefined, configurable: true });
  const { language, setLanguage, t } = await import("../../../../src/i18n/language");
  const first = language();
  setLanguage("ja");
  flush();
  const picked = [language(), t("lane.cancel")];
  setLanguage(undefined);
  flush();
  expect([typeof document, first, picked, language()]).toEqual([
    "undefined",
    "en",
    ["ja", "キャンセル"],
    "en",
  ]);
});
