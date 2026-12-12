// How the YAML front matter of a Markdown text shows, as GitHub shows it. The YAML reader is
// fetched only once a text starts with front matter, as it's larger than the rest of the page's
// Markdown.
import type { Element, ElementContent } from "hast";
import { createSignal } from "solid-js";

const FRONT_MATTER = /^---\r?\n/;

type Reader = (source: string) => unknown;
const [reader, setReader] = createSignal<Reader>();
let fetching = false;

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
