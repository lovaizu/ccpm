// A part rendered with the words in English, as one that takes nothing else of the page.
import { createComponent, type JSX } from "@solidjs/web";
import { LanguageContext } from "../../../src/i18n/words";

export function inEnglish(view: () => JSX.Element): () => JSX.Element {
  return () =>
    createComponent(LanguageContext, {
      value: () => "en" as const,
      get children() {
        return view();
      },
    });
}
