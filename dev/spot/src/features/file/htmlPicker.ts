// What the page and the picker in the frame of an HTML file, spot's server/picker.ts, say to each
// other.

/**
 * What the picker told the page: `picked`, with the marks of the part and of each element that
 * holds it, nearest first, and `shown`, the source of the file that the frame shows, which the
 * marks lie in; `selected`, as a click ended a mouse selection of text, with `first`, the marks of
 * the elements that hold the first text that it selects more than white space of, nearest first,
 * `last`, the same of the last such text, `text`, the text that it selected, `shown`, and `x` and
 * `y`, the point in the frame's viewport where the click ended it, in CSS pixels;
 * `stopped`, as Esc turned Point off; `used`, with the address, from the server's top, of each
 * file that the frame loaded from spot's server; or `place`, with where the user was as the page
 * shows the file again: `hash`, the address's #, "" where it has none, and `scrolls`, how far each
 * part is scrolled, in a form that only the picker reads, which the page gives back by
 * restoreMessage().
 */
export type Heard =
  | { kind: "picked"; marks: string[]; shown: string }
  | {
      kind: "selected";
      first: string[];
      last: string[];
      text: string;
      shown: string;
      x: number;
      y: number;
    }
  | { kind: "stopped" }
  | { kind: "used"; addresses: string[] }
  | { kind: "place"; hash: string; scrolls: unknown };

/** Gives the message that tells the picker that Point turned on, where `on` is true, or off. */
export function pointMessage(on: boolean): { spot: "point"; on: boolean } {
  return { spot: "point", on };
}

/** Gives the message that tells the picker that the page shows the file again, to hear its place. */
export function reloadMessage(): { spot: "reload" } {
  return { spot: "reload" };
}

/**
 * Gives the message that tells the picker to scroll the file's parts back to `scrolls`, as the
 * picker told them in its `place`.
 */
export function restoreMessage(scrolls: unknown): { spot: "restore"; scrolls: unknown } {
  return { spot: "restore", scrolls };
}

function isStrings(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isCoordinate(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/**
 * Gives what the message `data` that came from the frame tells, or undefined where it's none of
 * the picker's messages, as one that a script of the file sent, so that the page leaves it be.
 */
export function heardOf(data: unknown): Heard | undefined {
  if (typeof data !== "object" || data === null) return undefined;
  const { spot, marks, shown, first, last, text, x, y, on, addresses, hash, scrolls } =
    data as Record<string, unknown>;
  if (spot === "picked" && isStrings(marks) && typeof shown === "string") {
    return { kind: "picked", marks, shown };
  }
  if (
    spot === "selected" &&
    isStrings(first) &&
    isStrings(last) &&
    typeof text === "string" &&
    typeof shown === "string" &&
    isCoordinate(x) &&
    isCoordinate(y)
  ) {
    return { kind: "selected", first, last, text, shown, x, y };
  }
  if (spot === "point" && on === false) return { kind: "stopped" };
  if (spot === "used" && isStrings(addresses)) return { kind: "used", addresses };
  // A # alone, so that what follows the file's address names no other file.
  if (spot === "place" && typeof hash === "string" && (hash === "" || hash.startsWith("#"))) {
    return { kind: "place", hash, scrolls };
  }
  return undefined;
}
