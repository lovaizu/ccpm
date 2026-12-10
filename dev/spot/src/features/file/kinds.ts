// What the page makes of a file by its name: a Markdown or an HTML file, which it renders; code,
// which it colors and leaves as written; or text, whose prose the developer can read translated.
import { languageIdOf } from "./highlight";

// The names of a Markdown file, as GitHub renders one: its extension, case aside.
const MARKDOWN = /\.(?:md|markdown)$/i;
// The names of an HTML file, as a browser opens one from the disk: its extension, case aside.
const HTML = /\.html?$/i;

/**
 * The kind of a file that the page shows as text: "markdown" and "html", which it renders; "code",
 * a file in a language that the page colors; or "text", any other.
 */
export type FileKind = "markdown" | "html" | "code" | "text";

/**
 * Gives the kind of the file at `path`: "markdown" or "html" by its extension, case aside; else
 * "code" where the page colors its language, as languageIdOf() of highlight.ts reads it from the
 * file's name; else "text", as a .txt or .log file, a file with no extension, or one in a language
 * that the page carries no grammar of.
 */
export function kindOf(path: string): FileKind {
  if (MARKDOWN.test(path)) return "markdown";
  if (HTML.test(path)) return "html";
  return languageIdOf(path) === undefined ? "text" : "code";
}
