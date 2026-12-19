// Which text the page reads as JSON, and the lines that each of its values lies on, which the YAML
// reader that the page already carries finds, as each JSON text is YAML whose nodes it places. The
// reader is fetched only once a JSON file first needs it, as elements/frontmatter.ts fetches it, so
// that the page's first load doesn't carry it.

/** Counted from 1. */
export type Lines = { start: number; end: number };

/** `text` is a string's value, or a number, true, false, or null as the file writes it. */
export type Scalar = {
  type: "string" | "number" | "boolean" | "null";
  text: string;
  linesFrom1: Lines;
};

/** `linesFrom1` runs from the key to the end of its value. */
type Entry = { key: string; linesFrom1: Lines; value: Value };

export type Value =
  | Scalar
  | { type: "object"; entries: Entry[]; linesFrom1: Lines }
  | { type: "array"; items: Value[]; linesFrom1: Lines };

/**
 * Undefined for a text that isn't strict JSON, or where the reader can't be fetched, such as with
 * the server stopped, which the page shows as code, as before.
 */
export function valueOf(_text: string): Promise<Value | undefined> {
  throw new Error("TODO(rn@ccpm): valueOf, the JSON value with each value's lines");
}
