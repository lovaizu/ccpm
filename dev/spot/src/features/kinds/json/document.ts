// The rules that turn any JSON value into what a person reads as a document: headings, name–value
// pairs, tables, lists, and paragraphs, each part with its path and its lines.
import type { Element } from "../../sheet/element";
import type { Lines, Scalar, Value } from "./parse";
import { pathOf, type Step } from "./path";

/** `path` is left out for the file's whole value, which its lines name alone. */
type Placed = { path?: string; linesFrom1: Lines };

/** `level` is 1 for a name at the file's top. */
type Heading = Placed & { type: "heading"; level: number; name: string; parts: Part[] };

type Cell = Placed & { value: Scalar };

type Row = Placed & { cells: Cell[] };

type Item = Placed & { parts: Part[] };

export type Part =
  | Heading
  | (Placed & { type: "pair"; name: string; value: Scalar })
  | (Placed & { type: "value"; value: Scalar })
  | (Placed & { type: "paragraph"; text: string })
  | (Placed & { type: "table"; columns: string[]; rows: Row[] })
  | (Placed & { type: "list"; items: Item[] });

// A string longer than this, or one that holds a line break, reads as a paragraph, not as a value
// beside its name.
const LONGEST_VALUE = 80;

// HTML has no heading below its sixth level, so a deeper object shows at the sixth.
const DEEPEST_LEVEL = 6;

type Holder = Value & { type: "object" | "array" };

function placed(steps: Step[], linesFrom1: Lines): Placed {
  const [first, ...rest] = steps;
  return first === undefined ? { linesFrom1 } : { path: pathOf([first, ...rest]), linesFrom1 };
}

function isLong(value: Scalar): boolean {
  return (
    value.type === "string" && (value.text.length > LONGEST_VALUE || value.text.includes("\n"))
  );
}

function isPlain(value: Value): value is Scalar {
  return value.type !== "object" && value.type !== "array";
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

function partsOfHolder(value: Holder, steps: Step[], level: number): Part[] {
  if (value.type === "object") {
    return value.entries.map((entry) => {
      const at = placed([...steps, entry.key], entry.linesFrom1);
      const inner = entry.value;
      if (isPlain(inner) && !isLong(inner)) {
        return { type: "pair", ...at, name: entry.key, value: inner };
      }
      return {
        type: "heading",
        ...at,
        level: Math.min(level, DEEPEST_LEVEL),
        name: entry.key,
        parts: partsAt(inner, [...steps, entry.key], level + 1),
      };
    });
  }
  if (value.items.length === 0) return [];
  const at = placed(steps, value.linesFrom1);
  const table = rowsOf(value.items, steps);
  if (table !== undefined) return [{ type: "table", ...at, ...table }];
  return [
    {
      type: "list",
      ...at,
      items: value.items.map((item, index) => ({
        ...placed([...steps, index], item.linesFrom1),
        parts: partsAt(item, [...steps, index], level),
      })),
    },
  ];
}

// `level` is the heading level of a name in the value.
function partsAt(value: Value, steps: Step[], level: number): Part[] {
  if (!isPlain(value)) return partsOfHolder(value, steps, level);
  const at = placed(steps, value.linesFrom1);
  return isLong(value)
    ? [{ type: "paragraph", ...at, text: value.text }]
    : [{ type: "value", ...at, value }];
}

export function partsOf(value: Value): Part[] {
  return partsAt(value, [], 1);
}

function placeOf(part: Placed): Element {
  return { lines: part.linesFrom1, atFrom1: part.linesFrom1.start };
}

function placesWithin(part: Part): Element[] {
  if (part.type === "heading") return placesOf(part.parts);
  if (part.type === "table") {
    return part.rows.flatMap((row) => [placeOf(row), ...row.cells.map(placeOf)]);
  }
  if (part.type === "list") {
    return part.items.flatMap((item) => [placeOf(item), ...placesOf(item.parts)]);
  }
  return [];
}

/** The places that the threads lie beside, each part's first line, as its frame carries it. */
export function placesOf(parts: Part[]): Element[] {
  return parts.flatMap((part) => [placeOf(part), ...placesWithin(part)]);
}
