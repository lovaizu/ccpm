import type { JSX } from "@solidjs/web";
import type { BundledLanguage } from "shiki";
import { createDeferred } from "solid-js";
import {
  createHighlighterCore,
  getTokenStyleObject,
  type HighlighterCore,
  type LanguageRegistration,
  type TokenStyles,
} from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

export type Token = { text: string; style: JSX.CSSProperties };

type Language = {
  id: BundledLanguage;
  aliases: string[];
  grammar: () => Promise<{ default: LanguageRegistration[] }>;
};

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

const LANGUAGES = new Map(
  BUNDLED.flatMap((language) =>
    [language.id, ...language.aliases].map((name) => [name, language] as const),
  ),
);

export const THEMES = { light: "catppuccin-latte", dark: "catppuccin-mocha" } as const;

const LONGEST_COLORED_LINE = 1000;
const NO_TIME_LIMIT = 0;

let highlighter: Promise<HighlighterCore> | undefined;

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

function languageOf(path: string): Language | undefined {
  const name = path.slice(path.lastIndexOf("/") + 1).toLowerCase();
  return LANGUAGES.get(name) ?? LANGUAGES.get(name.slice(name.lastIndexOf(".") + 1));
}

export function languageIdOf(path: string): BundledLanguage | undefined {
  return languageOf(path)?.id;
}

async function tokensOf(path: string, lines: string[]): Promise<Token[][] | undefined> {
  const language = languageOf(path);
  if (language === undefined) return undefined;
  const shiki = await highlighterOf();
  try {
    await shiki.loadLanguage(language.grammar);
  } catch {
    return undefined;
  }
  const tokens = shiki.codeToTokensWithThemes(lines.join("\n"), {
    lang: language.id,
    themes: THEMES,
    tokenizeMaxLineLength: LONGEST_COLORED_LINE,
    tokenizeTimeLimit: NO_TIME_LIMIT,
  });
  return tokens.map((line) =>
    line.map((token) => ({ text: token.content, style: styleOf(token.variants) })),
  );
}

function styleOf(variants: Record<keyof typeof THEMES, TokenStyles>): JSX.CSSProperties {
  return {
    ...getTokenStyleObject(variants.light),
    color: `light-dark(${variants.light.color}, ${variants.dark.color})`,
  };
}

export function useTokens(
  path: () => string,
  lines: () => string[],
): (indexFrom0: number, line: string) => Token[] | undefined {
  const tokens = createDeferred(() => tokensOf(path(), lines()), { loadingValue: undefined });
  return (indexFrom0, line) => {
    const read = tokens()?.[indexFrom0];
    return read?.map((token) => token.text).join("") === line ? read : undefined;
  };
}
