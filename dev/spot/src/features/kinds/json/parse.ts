// Which text the page reads as JSON, and the lines that each of its values lies on, which the YAML
// reader that the page already carries finds, as each JSON text is YAML whose nodes it places. The
// reader is fetched only once a JSON file first needs it, as elements/frontmatter.ts fetches it, so
// that the page's first load doesn't carry it.
import type { LineCounter, ParsedNode, Range, Scalar as YamlScalar } from "yaml";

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

type Yaml = typeof import("yaml");

export function isStrictJson(text: string): boolean {
  try {
    JSON.parse(text);
    return true;
  } catch {
    // JSON.parse throws only for a text that isn't strict JSON.
    return false;
  }
}

async function yamlReader(): Promise<Yaml | undefined> {
  try {
    return await import("yaml");
  } catch {
    // Whatever stops the reader, such as a server stopped or a page older than the build that the
    // server hands out, the file still reads as code.
    return undefined;
  }
}

type Read = { yaml: Yaml; text: string; counter: LineCounter };

function linesOf(read: Read, [from, to]: Range): Lines {
  return { start: read.counter.linePos(from).line, end: read.counter.linePos(to - 1).line };
}

function scalarOf(read: Read, node: YamlScalar.Parsed): Scalar {
  const linesFrom1 = linesOf(read, node.range);
  if (node.type === "QUOTE_DOUBLE") return { type: "string", text: String(node.value), linesFrom1 };
  const written = read.text.slice(node.range[0], node.range[1]);
  if (written === "null") return { type: "null", text: written, linesFrom1 };
  if (written === "true" || written === "false") {
    return { type: "boolean", text: written, linesFrom1 };
  }
  return { type: "number", text: written, linesFrom1 };
}

function scalarNodeOf(read: Read, node: ParsedNode | null): YamlScalar.Parsed {
  /* istanbul ignore if -- a JSON text holds no alias and no key or value left empty */
  if (!(node instanceof read.yaml.Scalar)) {
    throw new Error("spot: a JSON text read as YAML gave a node that JSON doesn't write");
  }
  return node;
}

function valueAt(read: Read, node: ParsedNode | null): Value {
  if (node instanceof read.yaml.YAMLMap) {
    return {
      type: "object",
      entries: node.items.map((pair) => {
        const key = scalarNodeOf(read, pair.key);
        const value = valueAt(read, pair.value);
        return {
          key: String(key.value),
          linesFrom1: { start: linesOf(read, key.range).start, end: value.linesFrom1.end },
          value,
        };
      }),
      linesFrom1: linesOf(read, node.range),
    };
  }
  if (node instanceof read.yaml.YAMLSeq) {
    return {
      type: "array",
      items: node.items.map((item) => valueAt(read, item)),
      linesFrom1: linesOf(read, node.range),
    };
  }
  return scalarOf(read, scalarNodeOf(read, node));
}

/**
 * Undefined for a text that isn't strict JSON, or where the reader can't be fetched, such as with
 * the server stopped, which the page shows as code, as before.
 */
export async function valueOf(text: string): Promise<Value | undefined> {
  if (!isStrictJson(text)) return undefined;
  const yaml = await yamlReader();
  if (yaml === undefined) return undefined;
  const counter = new yaml.LineCounter();
  // A JSON object may name a key twice, which YAML refuses by default.
  const document = yaml.parseDocument(text, { lineCounter: counter, uniqueKeys: false });
  return valueAt({ yaml, text, counter }, document.contents);
}
