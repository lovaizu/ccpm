// How @pierre/diffs colors the diff of a file: in the languages and the themes that the page colors
// a file's lines in, as features/file/highlight.ts gives them, and no other, so that a diff reads as
// its file does and the page carries no grammar or theme more.
import { registerCustomLanguage, registerCustomTheme } from "@pierre/diffs";
import { BUNDLED, languageIdOf, THEMES } from "../file/highlight";

// Whether @pierre/diffs has the page's languages and themes, which it takes once.
let registered = false;

// Hands @pierre/diffs each language of the page by its id, and the theme of each scheme, each
// imported only once a diff asks for it.
function register(): void {
  for (const language of BUNDLED) registerCustomLanguage(language.id, language.grammar);
  registerCustomTheme(THEMES.light, () => import("shiki/themes/catppuccin-latte.mjs"));
  registerCustomTheme(THEMES.dark, () => import("shiki/themes/catppuccin-mocha.mjs"));
  registered = true;
}

/**
 * Gives the language, by its id in Shiki, that @pierre/diffs is to color the diff of the file at
 * `path` in: the one that its whole name or else its extension names, as languageIdOf() of
 * highlight.ts gives it, or `text`, plain, where the page carries none. The first call hands
 * @pierre/diffs each language that the page carries, and the themes THEMES of highlight.ts names,
 * Catppuccin's Latte and Mocha, so that it loads none of its own.
 */
export function languageOfDiff(path: string): string {
  if (!registered) register();
  return languageIdOf(path) ?? "text";
}

/** The theme of each scheme that @pierre/diffs colors a diff in, by Shiki's names. */
export { THEMES };
