// Which language a file of the page is in, as its name tells, of the languages that the page
// carries, and the color of each run of its lines, as Shiki's grammar of the language reads them, in
// the colors of Catppuccin's themes that Shiki bundles, Latte in the light scheme and Mocha in the
// dark, which the diff of a file takes too.
import type { JSX } from "@solidjs/web";
import type { BundledLanguage } from "shiki";
import { createEffect, createSignal } from "solid-js";
import {
  createHighlighterCore,
  getTokenStyleObject,
  type HighlighterCore,
  type LanguageRegistration,
  type TokenStyles,
} from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

/** A run of a line's text in one color and face. */
export type Run = { text: string; style: JSX.CSSProperties };

// A language that the page colors: its id in Shiki, the other names that Shiki gives it, and its
// grammar, which the page fetches only once a file in it opens.
type Language = {
  id: BundledLanguage;
  aliases: string[];
  grammar: () => Promise<{ default: LanguageRegistration[] }>;
};

/**
 * The languages that the page colors, each by its id in Shiki, the other names that Shiki gives it,
 * and the import of its grammar.
 */
// The languages common in repositories: the ten most used on GitHub, as GitHub's Octoverse 2024
// counts them, then Rust, Ruby, Kotlin, and Swift, then the languages of a repository's
// documents, data, and builds. Every installed copy of spot carries each grammar listed here, and
// all of Shiki's grew the page from about 0.56 MB to 8.9 MB, so a file in another language shows
// plain. The aliases are Shiki's own. Each grammar's import names its module in full, not by the
// id, as the bundler makes a grammar a file of the page only from an import that names it.
export const BUNDLED: Language[] = [
  { id: "python", aliases: ["py"], grammar: () => import("shiki/langs/python.mjs") },
  {
    id: "javascript",
    aliases: ["js", "cjs", "mjs"],
    grammar: () => import("shiki/langs/javascript.mjs"),
  },
  {
    id: "typescript",
    aliases: ["ts", "cts", "mts"],
    grammar: () => import("shiki/langs/typescript.mjs"),
  },
  { id: "java", aliases: [], grammar: () => import("shiki/langs/java.mjs") },
  { id: "csharp", aliases: ["c#", "cs"], grammar: () => import("shiki/langs/csharp.mjs") },
  { id: "cpp", aliases: ["c++"], grammar: () => import("shiki/langs/cpp.mjs") },
  { id: "php", aliases: [], grammar: () => import("shiki/langs/php.mjs") },
  {
    id: "shellscript",
    aliases: ["bash", "sh", "shell", "zsh"],
    grammar: () => import("shiki/langs/shellscript.mjs"),
  },
  { id: "c", aliases: [], grammar: () => import("shiki/langs/c.mjs") },
  { id: "go", aliases: [], grammar: () => import("shiki/langs/go.mjs") },
  { id: "rust", aliases: ["rs"], grammar: () => import("shiki/langs/rust.mjs") },
  { id: "ruby", aliases: ["rb"], grammar: () => import("shiki/langs/ruby.mjs") },
  { id: "kotlin", aliases: ["kt", "kts"], grammar: () => import("shiki/langs/kotlin.mjs") },
  { id: "swift", aliases: [], grammar: () => import("shiki/langs/swift.mjs") },
  { id: "jsx", aliases: [], grammar: () => import("shiki/langs/jsx.mjs") },
  { id: "tsx", aliases: [], grammar: () => import("shiki/langs/tsx.mjs") },
  { id: "html", aliases: [], grammar: () => import("shiki/langs/html.mjs") },
  { id: "css", aliases: [], grammar: () => import("shiki/langs/css.mjs") },
  { id: "scss", aliases: [], grammar: () => import("shiki/langs/scss.mjs") },
  { id: "markdown", aliases: ["md"], grammar: () => import("shiki/langs/markdown.mjs") },
  { id: "json", aliases: [], grammar: () => import("shiki/langs/json.mjs") },
  { id: "jsonc", aliases: [], grammar: () => import("shiki/langs/jsonc.mjs") },
  { id: "yaml", aliases: ["yml"], grammar: () => import("shiki/langs/yaml.mjs") },
  { id: "toml", aliases: [], grammar: () => import("shiki/langs/toml.mjs") },
  { id: "xml", aliases: [], grammar: () => import("shiki/langs/xml.mjs") },
  { id: "ini", aliases: ["properties"], grammar: () => import("shiki/langs/ini.mjs") },
  { id: "sql", aliases: [], grammar: () => import("shiki/langs/sql.mjs") },
  { id: "docker", aliases: ["dockerfile"], grammar: () => import("shiki/langs/docker.mjs") },
  { id: "make", aliases: ["makefile"], grammar: () => import("shiki/langs/make.mjs") },
  { id: "diff", aliases: [], grammar: () => import("shiki/langs/diff.mjs") },
];

// Each language under its id and each of its aliases, which are the extensions and names of its
// files.
const LANGUAGES = new Map(
  BUNDLED.flatMap((language) =>
    [language.id, ...language.aliases].map((name) => [name, language] as const),
  ),
);

/** The theme of each scheme, by Shiki's names. */
// Chosen for the reasons that the Color section of dev/spot/DESIGN.md gives. highlighterOf() imports
// each by a module path that names it again.
export const THEMES = { light: "catppuccin-latte", dark: "catppuccin-mocha" } as const;

// A line longer than this, such as one of a minified bundle, takes the grammar long enough to hold
// up the page, so it comes as one run in the themes' color of text.
const LONGEST_LINE = 1000;

let highlighter: Promise<HighlighterCore> | undefined;

// Made once, as the first file in a known language opens, which is when the page fetches the
// themes, with no language loaded until a file asks for one. The engine is the one in JavaScript,
// as the page's Content-Security-Policy runs no WebAssembly; a pattern of a grammar that it can't
// translate matches nothing, so the grammar still colors the rest.
function highlighterOf(): Promise<HighlighterCore> {
  highlighter ??= createHighlighterCore({
    themes: [
      import("shiki/themes/catppuccin-latte.mjs"),
      import("shiki/themes/catppuccin-mocha.mjs"),
    ],
    engine: createJavaScriptRegexEngine({ forgiving: true }),
  });
  return highlighter;
}

// The language that the file's whole name names, such as `Dockerfile`, or else its extension.
function languageOf(path: string): Language | undefined {
  const name = path.slice(path.lastIndexOf("/") + 1).toLowerCase();
  return LANGUAGES.get(name) ?? LANGUAGES.get(name.slice(name.lastIndexOf(".") + 1));
}

/**
 * Gives the id in Shiki of the language that the file at `path` is in, by its whole name, such as
 * `Dockerfile`, or else its extension, case aside, or undefined where the page carries none.
 */
export function languageIdOf(path: string): BundledLanguage | undefined {
  return languageOf(path)?.id;
}

// The runs of each of `lines`, in their order, as the language of the file at `path` reads them, or
// undefined where the page doesn't carry the language or its grammar doesn't load. Never rejects.
async function runsOf(path: string, lines: string[]): Promise<Run[][] | undefined> {
  const language = languageOf(path);
  if (language === undefined) return undefined;
  const shiki = await highlighterOf();
  try {
    await shiki.loadLanguage(language.grammar);
  } catch {
    // Whatever stops the grammar, such as a server stopped or a page older than the build that
    // the server hands out, the file still reads in the ink.
    return undefined;
  }
  const tokens = shiki.codeToTokensWithThemes(lines.join("\n"), {
    lang: language.id,
    themes: THEMES,
    tokenizeMaxLineLength: LONGEST_LINE,
  });
  return tokens.map((line) =>
    line.map((token) => ({ text: token.content, style: styleOf(token.variants) })),
  );
}

// A run's color in light-dark(), which shows Latte's or Mocha's as the page's scheme is light or
// dark, and its face, Latte's, as Latte and Mocha give each token the same.
function styleOf(variants: Record<keyof typeof THEMES, TokenStyles>): JSX.CSSProperties {
  return {
    ...getTokenStyleObject(variants.light),
    color: `light-dark(${variants.light.color}, ${variants.dark.color})`,
  };
}

/**
 * Gives, for `lines()`, the lines of a file named `path()`, a function that gives the runs of the
 * line at `index`, from 0, whose text is `line`, in their order, joined being that line, as the
 * file's language reads them. The function gives undefined, so the line shows plain, until they
 * come, for a line whose text isn't what they were read from, as once Claude Code changes it, and
 * for good where the file's name, whole or by its extension, case aside, names none of the
 * languages that the page carries, such as `ts`, `py`, `md` or `Dockerfile`, or where the
 * language's grammar doesn't load from the server. A run's style gives its color for the light and
 * the dark scheme alike, by CSS's light-dark(). A line longer than 1000 characters comes as one run
 * in the color of text. Call it where a component runs, as it reads them again on
 * each change to `path()` or `lines()`.
 */
export function useRuns(
  path: () => string,
  lines: () => string[],
): (index: number, line: string) => Run[] | undefined {
  // The runs of the lines as last read, which the lines that Claude Code left keep while the
  // changed ones wait for their new colors.
  const [runs, setRuns] = createSignal<Run[][] | undefined>();
  createEffect(
    () => ({ path: path(), lines: lines() }),
    (now) => {
      let current = true;
      void runsOf(now.path, now.lines).then((read) => {
        if (current) setRuns(read);
      });
      // The lines may change again before their colors come, which then come too late to show.
      return () => {
        current = false;
      };
    },
  );
  return (index, line) => {
    const read = runs()?.[index];
    return read?.map((run) => run.text).join("") === line ? read : undefined;
  };
}
