// How the YAML front matter of a Markdown text shows, as GitHub shows it. The YAML reader is
// fetched only once a text starts with front matter, as it's larger than the rest of the page's
// Markdown.
import type { Element, ElementContent } from "hast";
import { type Accessor, createMemo, createRoot, runWithOwner } from "solid-js";

const FRONT_MATTER = /^---\r?\n/;

type Reader = (source: string) => unknown;

// Made at the first text that asks, apart from it, so that the reader stays once that text is gone.
let reader: Accessor<Reader | undefined> | undefined;

export function yamlReaderOf(text: string): Reader | undefined {
  if (!FRONT_MATTER.test(text)) return undefined;
  reader ??= runWithOwner(null, () =>
    createRoot(() =>
      createMemo(() => import("yaml").then((module): Reader => module.parse), {
        loadingValue: undefined,
      }),
    ),
  );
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
