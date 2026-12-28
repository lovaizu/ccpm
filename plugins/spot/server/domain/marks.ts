import { join } from "node:path";
import { MARK, SHOWN } from "../../contract/picker";

const MARKUP_PIECE_AS_BROWSER_READS =
  /<!--(?:-?>|[\s\S]*?(?:-->|$))|<!\[CDATA\[[\s\S]*?(?:\]\]>|$)|<[!?][^>]*>?|<\/[^>]*>?|<([A-Za-z][^\t\n\f\r />]*)(?:[^>=]|=[\t\n\f\r ]*(?:"[^"]*"?|'[^']*'?|))*>?/g;

const DOCTYPE = /^<!doctype/i;

const TEXT_CONTENT_ONLY = new Set([
  "script",
  "style",
  "textarea",
  "title",
  "xmp",
  "iframe",
  "noembed",
  "noframes",
  "noscript",
]);
const TEXT_TO_END = "plaintext";

export function markedHtml(html: string, script: string): string {
  const pieces: string[] = [];
  let copied = 0;
  let scriptAt: number | undefined;
  let line = 1;
  let lineStart = 0;
  let counted = 0;
  const lineAndColumnFrom1Of = (index: number): string => {
    for (let at = html.indexOf("\n", counted); at !== -1 && at < index;) {
      line += 1;
      lineStart = at + 1;
      at = html.indexOf("\n", lineStart);
    }
    counted = index;
    return `${line}:${index - lineStart + 1}`;
  };
  MARKUP_PIECE_AS_BROWSER_READS.lastIndex = 0;
  for (
    let piece = MARKUP_PIECE_AS_BROWSER_READS.exec(html);
    piece !== null;
    piece = MARKUP_PIECE_AS_BROWSER_READS.exec(html)
  ) {
    const name = piece[1];
    if (name === undefined) {
      if (scriptAt === undefined && DOCTYPE.test(piece[0]))
        scriptAt = MARKUP_PIECE_AS_BROWSER_READS.lastIndex;
      continue;
    }
    scriptAt ??= 0;
    const nameEnd = piece.index + 1 + name.length;
    pieces.push(html.slice(copied, nameEnd), ` ${MARK}="${lineAndColumnFrom1Of(piece.index)}"`);
    copied = nameEnd;
    const lower = name.toLowerCase();
    if (lower === TEXT_TO_END) break;
    if (TEXT_CONTENT_ONLY.has(lower)) {
      const end = new RegExp(`</${lower}(?:[\\t\\n\\f\\r />]|$)`, "ig");
      end.lastIndex = MARKUP_PIECE_AS_BROWSER_READS.lastIndex;
      MARKUP_PIECE_AS_BROWSER_READS.lastIndex = end.exec(html)?.index ?? html.length;
    }
  }
  pieces.push(html.slice(copied));
  const marked = pieces.join("");
  const at = scriptAt ?? 0;
  return marked.slice(0, at) + script + marked.slice(at);
}

const PICKER = (
  await Promise.all(
    (
      await Bun.build({
        entrypoints: [join(import.meta.dir, "..", "picker.ts")],
        target: "browser",
        format: "iife",
        minify: true,
      })
    ).outputs.map((output) => output.text()),
  )
).join("");

export function pickerFor(source: string): string {
  const value = source.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("\r", "&#13;");
  return `<script ${SHOWN}="${value}">${PICKER}</script>`;
}
