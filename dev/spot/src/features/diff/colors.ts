// How @pierre/diffs colors the diff of a file: in the languages and the themes that the page colors
// a file's lines in, as features/sheet/highlight.ts gives them, and no other, so that a diff reads as
// its file does and the page carries no grammar or theme more.
import { registerCustomLanguage, registerCustomTheme } from "@pierre/diffs";
import { BUNDLED, languageIdOf, THEMES } from "../sheet/highlight";

// @pierre/diffs takes the page's languages and themes once.
let registered = false;

function register(): void {
  for (const language of BUNDLED) registerCustomLanguage(language.id, language.grammar);
  registerCustomTheme(THEMES.light, () => import("shiki/themes/catppuccin-latte.mjs"));
  registerCustomTheme(THEMES.dark, () => import("shiki/themes/catppuccin-mocha.mjs"));
  registered = true;
}

export function languageOfDiff(path: string): string {
  if (!registered) register();
  return languageIdOf(path) ?? "text";
}
