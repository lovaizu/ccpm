// What the page and the picker in the frame of an HTML file, spot's server/picker.ts, say to each
// other.

/**
 * `scrolls` is in a form that only the picker reads, which the page gives back by restoreMessage().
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

export function pointMessage(on: boolean): { spot: "point"; on: boolean } {
  return { spot: "point", on };
}

export function reloadMessage(): { spot: "reload" } {
  return { spot: "reload" };
}

export function restoreMessage(scrolls: unknown): { spot: "restore"; scrolls: unknown } {
  return { spot: "restore", scrolls };
}

function isStrings(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isCoordinate(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** A message that a script of the file sent is none of the picker's, so the page leaves it be. */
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
