import type { LineCounter, ParsedNode, Range, Scalar as YamlScalar } from "yaml";

export type LinesFrom1 = { start: number; end: number };

export type Scalar = {
  type: "string" | "number" | "boolean" | "null";
  text: string;
  linesFrom1: LinesFrom1;
};

type Entry = { key: string; linesFrom1: LinesFrom1; value: Value };

export type Value =
  | Scalar
  | { type: "object"; entries: Entry[]; linesFrom1: LinesFrom1 }
  | { type: "array"; items: Value[]; linesFrom1: LinesFrom1 };

type Yaml = typeof import("yaml");

export function isStrictJson(text: string): boolean {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}

async function yamlReader(): Promise<Yaml | undefined> {
  try {
    return await import("yaml");
  } catch {
    return undefined;
  }
}

type Read = { yaml: Yaml; text: string; counter: LineCounter };

function linesOf(read: Read, [from, to]: Range): LinesFrom1 {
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

export async function valueOf(text: string): Promise<Value | undefined> {
  if (!isStrictJson(text)) return undefined;
  const yaml = await yamlReader();
  if (yaml === undefined) return undefined;
  const counter = new yaml.LineCounter();
  const document = yaml.parseDocument(text, { lineCounter: counter, uniqueKeys: false });
  return valueAt({ yaml, text, counter }, document.contents);
}
