// What the page and the picker in the frame of an HTML file say to each other, the picker that
// spot's server/picker.ts holds and puts into the file, each a message whose `spot` names what it is:
// the page tells it that Point turned on or off, and it tells the page the part that a click picked,
// with the source of the file that the frame shows, or that Esc turned Point off.

/**
 * What the picker told the page: `picked`, with the marks of the part and of each element that
 * holds it, nearest first, and `shown`, the source of the file that the frame shows, which the
 * marks lie in; or `stopped`, as Esc turned Point off.
 */
export type Heard = { kind: "picked"; marks: string[]; shown: string } | { kind: "stopped" };

/** Gives the message that tells the picker that Point turned on, where `on` is true, or off. */
export function pointMessage(on: boolean): { spot: "point"; on: boolean } {
  return { spot: "point", on };
}

/**
 * Gives what the message `data` that came from the frame tells, or undefined where it's none of
 * the picker's messages, as one that a script of the file sent, so that the page leaves it be.
 */
export function heardOf(data: unknown): Heard | undefined {
  if (typeof data !== "object" || data === null) return undefined;
  const { spot, marks, shown, on } = data as Record<string, unknown>;
  if (
    spot === "picked" &&
    Array.isArray(marks) &&
    marks.every((mark) => typeof mark === "string") &&
    typeof shown === "string"
  ) {
    return { kind: "picked", marks, shown };
  }
  if (spot === "point" && on === false) return { kind: "stopped" };
  return undefined;
}
