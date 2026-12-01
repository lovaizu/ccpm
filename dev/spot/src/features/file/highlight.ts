// Which language a file of the page is in, as its name tells, and the color of each run of its
// lines, as Shiki's grammar of the language reads them, in Shiki's CSS variables, which src/App.css
// sets to the page's colors of code.
import type { JSX } from "@solidjs/web";
import {
  createCssVariablesTheme,
  createHighlighterCore,
  getTokenStyleObject,
  type BundledLanguageInfo,
  type HighlighterCore,
} from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import { bundledLanguagesInfo } from "shiki/langs";

/** A run of a line's text in one color and face. */
export type Run = { text: string; style: JSX.CSSProperties };

// Each token's color is a var() of Shiki's variables, such as --shiki-token-keyword, so one
// reading of a file shows in the light and in the dark scheme alike.
const THEME = createCssVariablesTheme();

// A line longer than this, such as one of a minified bundle, takes the grammar long enough to hold
// up the page, so it comes as one run in the ink.
const LONGEST_LINE = 1000;

// Each language that Shiki knows, under its id and each of its aliases, such as `ts` or
// `dockerfile`, which are the extensions and names of its files.
const LANGUAGES = new Map(
  bundledLanguagesInfo.flatMap((info) =>
    [info.id, ...(info.aliases ?? [])].map((name) => [name, info] as const),
  ),
);

let highlighter: Promise<HighlighterCore> | undefined;

// Made once, as the first file in a known language opens, with no language loaded until a file
// asks for one. The engine is the one in JavaScript, as the page's Content-Security-Policy runs no
// WebAssembly; a pattern of a grammar that it can't translate matches nothing, so the grammar still
// colors the rest.
function highlighterOf(): Promise<HighlighterCore> {
  highlighter ??= createHighlighterCore({
    themes: [THEME],
    engine: createJavaScriptRegexEngine({ forgiving: true }),
  });
  return highlighter;
}

// The language that the file's whole name names, such as `Dockerfile`, or else its extension.
function languageOf(path: string): BundledLanguageInfo | undefined {
  const name = path.slice(path.lastIndexOf("/") + 1).toLowerCase();
  return LANGUAGES.get(name) ?? LANGUAGES.get(name.slice(name.lastIndexOf(".") + 1));
}

/**
 * Gives the runs of each of `lines`, in their order, as the language of the file at `path` reads
 * them, the runs of each line joined being that line, or undefined where the file's name, whole or
 * by its extension, names no language that Shiki knows by its id or an alias, case aside, such as
 * `ts`, `py`, `md` or `Dockerfile`. A line longer than 1000 characters comes as one run with no
 * color, so it takes the ink. Rejects where the language's grammar doesn't load from the server.
 */
export async function runsOf(path: string, lines: string[]): Promise<Run[][] | undefined> {
  const language = languageOf(path);
  if (language === undefined) return undefined;
  const shiki = await highlighterOf();
  await shiki.loadLanguage(language.import);
  const { tokens } = shiki.codeToTokens(lines.join("\n"), {
    lang: language.id,
    theme: THEME,
    tokenizeMaxLineLength: LONGEST_LINE,
  });
  return tokens.map((line) =>
    line.map((token) => ({ text: token.content, style: getTokenStyleObject(token) })),
  );
}
