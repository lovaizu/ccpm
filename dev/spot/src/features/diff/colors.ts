import { registerCustomLanguage, registerCustomTheme } from "@pierre/diffs";
import { BUNDLED, languageIdOf, THEMES } from "../sheet/highlight";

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
