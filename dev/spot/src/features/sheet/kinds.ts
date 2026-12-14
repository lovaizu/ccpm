// TODO(rn@ccpm): features/kinds/registry.ts takes this module's place, and the cases of
// tests/unit/page/features/sheet/kinds.test.ts lie in tests/unit/page/features/kinds/<kind>/.
// What the page makes of a file by its name: a Markdown or an HTML file, which it renders; code,
// which it colors and leaves as written; or text, whose prose the developer can read translated.
import { languageIdOf } from "./highlight";

// GitHub renders a file of these extensions as Markdown.
const MARKDOWN = /\.(?:md|markdown)$/i;
// A browser opens a file of these extensions from the disk as HTML.
const HTML = /\.html?$/i;

export type FileKind = "markdown" | "html" | "code" | "text";

export function kindOf(path: string): FileKind {
  if (MARKDOWN.test(path)) return "markdown";
  if (HTML.test(path)) return "html";
  return languageIdOf(path) === undefined ? "text" : "code";
}
