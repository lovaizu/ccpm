// How the YAML front matter of a Markdown text shows, as GitHub shows it: as a table, its keys the
// header and their values the one row under it, a list or a mapping in a value as a table of its
// own. The YAML reader is fetched only once a text starts with front matter, as it's larger than
// the rest of the page's Markdown.
import type { Element, ElementContent } from "hast";
import { createSignal } from "solid-js";

// The start of front matter: a line of three dashes, the text's first.
const FRONT_MATTER = /^---\r?\n/;

type Reader = (source: string) => unknown;
const [reader, setReader] = createSignal<Reader>();
let fetching = false;

/**
 * Gives, tracked, the function that reads YAML into its values, or undefined until it has come,
 * where `text` starts with front matter, fetching it the first time one does; or undefined, at no
 * cost, where it starts with none.
 */
export function yamlReaderOf(text: string): Reader | undefined {
  if (!FRONT_MATTER.test(text)) return undefined;
  if (!fetching) {
    fetching = true;
    void import("yaml").then((module) => setReader(() => (source: string) => module.parse(source)));
  }
  return reader();
}

function element(tagName: string, children: ElementContent[]): Element {
  return { type: "element", tagName, properties: {}, children };
}

// The cell content of `value`: a table of its own for a list or a mapping, or else its text.
function contentOf(value: unknown): ElementContent {
  if (Array.isArray(value)) {
    return element("table", [
      element("tbody", [
        element(
          "tr",
          value.map((item) => element("td", [contentOf(item)])),
        ),
      ]),
    ]);
  }
  if (typeof value === "object" && value !== null) return tableOf(value as Record<string, unknown>);
  return { type: "text", value: value === null || value === undefined ? "" : String(value) };
}

// The table of `mapping`: its keys the header, their values the row under it.
function tableOf(mapping: Record<string, unknown>): Element {
  const entries = Object.entries(mapping);
  return element("table", [
    element("thead", [
      element(
        "tr",
        entries.map(([key]) => element("th", [contentOf(key)])),
      ),
    ]),
    element("tbody", [
      element(
        "tr",
        entries.map(([, value]) => element("td", [contentOf(value)])),
      ),
    ]),
  ]);
}

/**
 * Gives the table of `source`, the YAML of front matter, read by `read`, as GitHub shows it, or
 * undefined where it isn't a mapping, or isn't YAML that `read` reads.
 */
export function frontMatterTableOf(source: string, read: Reader): Element | undefined {
  let value: unknown;
  try {
    value = read(source);
  } catch {
    // Whatever the reader throws, the front matter isn't YAML that it reads.
    return undefined;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return undefined;
  return tableOf(value as Record<string, unknown>);
}
