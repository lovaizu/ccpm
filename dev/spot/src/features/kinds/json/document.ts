// The rules that turn any JSON value into what a person reads as a document: headings, name–value
// pairs, tables, lists, and paragraphs, each part with its path and its lines.
import type { Element } from "../../sheet/element";
import type { Lines, Scalar, Value } from "./parse";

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

export function partsOf(_value: Value): Part[] {
  throw new Error("TODO(rn@ccpm): partsOf, the document's parts of the value");
}

/** The places that the threads lie beside, each part's first line, as its frame carries it. */
export function placesOf(_parts: Part[]): Element[] {
  throw new Error("TODO(rn@ccpm): placesOf, each part, row, cell, and item in order");
}
