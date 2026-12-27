// The rules that turn any JSON value into what a person reads as a document: headings, name–value
// pairs, tables, lists, and paragraphs, each part with its path and its lines.
import type { LineRange } from "../../../../../../plugins/spot/contract/thread";
import type { Element } from "../../sheet/element";
import type { Lines, Scalar, Value } from "./parse";
import { differOnlyInItemNumbers, pathOf, type Step } from "./path";

/** `path` is left out for the file's whole value, which its lines name alone. */
export type Placed = { path?: string; linesFrom1: Lines };

/** `depth` is 1 for a name at the file's top. */
type Heading = Placed & { type: "heading"; depth: number; name: string; parts: Part[] };

/** An object or an array that holds nothing, `text` as JSON writes it. */
type Empty = { type: "object" | "array"; text: "{}" | "[]"; linesFrom1: Lines };

export type Leaf = Scalar | Empty;

type Cell = Placed & { value: Scalar };

type Row = Placed & { cells: Cell[] };

type Item = Placed & { parts: Part[] };

export type Part =
  | Heading
  | (Placed & { type: "pair"; name: string; value: Leaf })
  | (Placed & { type: "value"; value: Leaf })
  | (Placed & { type: "paragraph"; text: string })
  | (Placed & { type: "table"; columns: string[]; rows: Row[] })
  | (Placed & { type: "list"; items: Item[] });

// A string longer than this, or one that holds a line break, reads as a paragraph, not as a value
// beside its name.
const LONGEST_VALUE = 80;

type ObjectValue = Extract<Value, { type: "object" }>;

type ArrayValue = Extract<Value, { type: "array" }>;

type Holder = ObjectValue | ArrayValue;

function placed(steps: Step[], linesFrom1: Lines): Placed {
  const [first, ...rest] = steps;
  return first === undefined ? { linesFrom1 } : { path: pathOf([first, ...rest]), linesFrom1 };
}

function isLong(value: Leaf): boolean {
  return (
    value.type === "string" && (value.text.length > LONGEST_VALUE || value.text.includes("\n"))
  );
}

function isPlain(value: Value): value is Scalar {
  return value.type !== "object" && value.type !== "array";
}

// An object or an array that holds nothing reads as a value, as a heading over nothing reads as a
// value left out.
function emptyOf(value: Holder): Empty | undefined {
  const size = value.type === "object" ? value.entries.length : value.items.length;
  if (size > 0) return undefined;
  return {
    type: value.type,
    text: value.type === "object" ? "{}" : "[]",
    linesFrom1: value.linesFrom1,
  };
}

// Objects of one shape, each value plain, as a table's cell can't hold an object or an array
// readably. The columns are the first object's keys, in its order.
function rowsOf(items: Value[], steps: Step[]): { columns: string[]; rows: Row[] } | undefined {
  const [first] = items;
  if (first?.type !== "object") return undefined;
  const columns = first.entries.map((entry) => entry.key);
  const rows: Row[] = [];
  for (const [index, item] of items.entries()) {
    if (item.type !== "object" || item.entries.length !== columns.length) return undefined;
    const row = [...steps, index];
    const cells: Cell[] = [];
    for (const column of columns) {
      const entry = item.entries.find((each) => each.key === column);
      if (entry === undefined || !isPlain(entry.value)) return undefined;
      cells.push({ ...placed([...row, column], entry.linesFrom1), value: entry.value });
    }
    rows.push({ ...placed(row, item.linesFrom1), cells });
  }
  return { columns, rows };
}

// A heading's section runs to the next heading of its level or above, so a pair after a nested
// heading would read as the nested object's, on the page and in the headings' outline.
function partsOfObject(value: ObjectValue, steps: Step[], depth: number): Part[] {
  const parts = value.entries.map((entry): Part => {
    const at = placed([...steps, entry.key], entry.linesFrom1);
    const inner = entry.value;
    const leaf = isPlain(inner) ? inner : emptyOf(inner);
    if (leaf !== undefined && !isLong(leaf)) {
      return { type: "pair", ...at, name: entry.key, value: leaf };
    }
    return {
      type: "heading",
      ...at,
      depth,
      name: entry.key,
      parts: partsAt(inner, [...steps, entry.key], depth + 1),
    };
  });
  return [
    ...parts.filter((part) => part.type !== "heading"),
    ...parts.filter((part) => part.type === "heading"),
  ];
}

function partsOfArray(value: ArrayValue, steps: Step[], depth: number): Part[] {
  const at = placed(steps, value.linesFrom1);
  const table = rowsOf(value.items, steps);
  if (table !== undefined) return [{ type: "table", ...at, ...table }];
  return [
    {
      type: "list",
      ...at,
      items: value.items.map((item, index) => ({
        ...placed([...steps, index], item.linesFrom1),
        parts: partsAt(item, [...steps, index], depth),
      })),
    },
  ];
}

function partsOfHolder(value: Holder, steps: Step[], depth: number): Part[] {
  const empty = emptyOf(value);
  if (empty !== undefined) {
    return [{ type: "value", ...placed(steps, value.linesFrom1), value: empty }];
  }
  return value.type === "object"
    ? partsOfObject(value, steps, depth)
    : partsOfArray(value, steps, depth);
}

function partsAt(value: Value, steps: Step[], depth: number): Part[] {
  if (!isPlain(value)) return partsOfHolder(value, steps, depth);
  const at = placed(steps, value.linesFrom1);
  return isLong(value)
    ? [{ type: "paragraph", ...at, text: value.text }]
    : [{ type: "value", ...at, value }];
}

export function partsOf(value: Value): Part[] {
  return partsAt(value, [], 1);
}

function placedWithin(part: Part): Placed[] {
  if (part.type === "heading") return placedIn(part.parts);
  if (part.type === "table") return part.rows.flatMap((row) => [row, ...row.cells]);
  if (part.type === "list") return part.items.flatMap((item) => [item, ...placedIn(item.parts)]);
  return [];
}

function placedIn(parts: Part[]): Placed[] {
  return parts.flatMap((part) => [part, ...placedWithin(part)]);
}

/**
 * The places that the threads lie beside, each part's first line, as its frame carries it, in the
 * file's order, as a thread lies beside the last place that starts at or before its line, and an
 * object's pairs show before its headings.
 */
export function placesOf(parts: Part[]): Element[] {
  return placedIn(parts)
    .map(({ linesFrom1 }) => ({ lines: linesFrom1, atFrom1: linesFrom1.start }))
    .toSorted((one, other) => one.lines.start - other.lines.start);
}

/**
 * An item that a fix adds before the picked one in an array changes the picked one's path. Where
 * several parts may be the picked one, the path stays as picked, which marks none of them, as a
 * wrong mark misleads more than none.
 */
export function withPathNow(picked: LineRange, parts: Part[]): LineRange {
  const pickedPath = picked.jsonPath;
  if (pickedPath === undefined) return picked;
  const paths = new Set(
    placedIn(parts).flatMap(({ path, linesFrom1 }) =>
      path !== undefined && linesFrom1.start === picked.start && linesFrom1.end === picked.end
        ? [path]
        : [],
    ),
  );
  if (paths.has(pickedPath)) return picked;
  const [path, another] = [...paths].filter((each) => differOnlyInItemNumbers(each, pickedPath));
  return path === undefined || another !== undefined ? picked : { ...picked, jsonPath: path };
}
