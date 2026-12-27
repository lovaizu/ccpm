// How an HTML file is marked with its lines, and given the script that picks a part of it.
import { join } from "node:path";
import { MARK, SHOWN } from "../../contract/picker";

// Each piece of the source that a tag may lie in or start, in its order of precedence: a comment,
// one written `<!-->` or `<!--->` among them; a CDATA section; a doctype or another `<!` or `<?`
// that a browser reads as a comment; an end tag; and a start tag, its name the first group, up to
// its `>`, a quoted value of an attribute holding any `>`. Each runs to the file's end where it
// doesn't close, as a browser reads it.
const PIECE =
  /<!--(?:-?>|[\s\S]*?(?:-->|$))|<!\[CDATA\[[\s\S]*?(?:\]\]>|$)|<[!?][^>]*>?|<\/[^>]*>?|<([A-Za-z][^\t\n\f\r />]*)(?:[^>=]|=[\t\n\f\r ]*(?:"[^"]*"?|'[^']*'?|))*>?/g;

// A doctype, which a browser reads in the standard mode only where nothing but a comment or space
// comes before it.
const DOCTYPE = /^<!doctype/i;

// The elements whose content a browser reads as text up to their end tag, as in a page whose scripts
// run, so that no tag in it starts an element; and the one whose content runs to the file's end.
const TEXT_ONLY = new Set([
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

/**
 * `script` goes after a doctype that comes before the first start tag, so that the browser keeps
 * its mode.
 */
export function markedHtml(html: string, script: string): string {
  const pieces: string[] = [];
  let copied = 0;
  let scriptAt: number | undefined;
  let line = 1;
  let lineStart = 0;
  let counted = 0;
  const placeOf = (index: number): string => {
    for (let at = html.indexOf("\n", counted); at !== -1 && at < index;) {
      line += 1;
      lineStart = at + 1;
      at = html.indexOf("\n", lineStart);
    }
    counted = index;
    return `${line}:${index - lineStart + 1}`;
  };
  PIECE.lastIndex = 0;
  for (let piece = PIECE.exec(html); piece !== null; piece = PIECE.exec(html)) {
    const name = piece[1];
    if (name === undefined) {
      if (scriptAt === undefined && DOCTYPE.test(piece[0])) scriptAt = PIECE.lastIndex;
      continue;
    }
    scriptAt ??= 0;
    const nameEnd = piece.index + 1 + name.length;
    pieces.push(html.slice(copied, nameEnd), ` ${MARK}="${placeOf(piece.index)}"`);
    copied = nameEnd;
    const lower = name.toLowerCase();
    if (lower === TEXT_TO_END) break;
    if (TEXT_ONLY.has(lower)) {
      const end = new RegExp(`</${lower}(?:[\\t\\n\\f\\r />]|$)`, "ig");
      end.lastIndex = PIECE.lastIndex;
      PIECE.lastIndex = end.exec(html)?.index ?? html.length;
    }
  }
  pieces.push(html.slice(copied));
  const marked = pieces.join("");
  // Each mark lies after the script's place, so the place found in the source is the same in the
  // marked text.
  const at = scriptAt ?? 0;
  return marked.slice(0, at) + script + marked.slice(at);
}

// The browser runs no TypeScript, and the frame loads nothing that the picker imports.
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

// A CR in the source goes as a reference, as the browser's reading of a page turns a CR into LF,
// so that the browser reads the source back as it is.
export function pickerFor(source: string): string {
  const value = source.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("\r", "&#13;");
  return `<script ${SHOWN}="${value}">${PICKER}</script>`;
}
