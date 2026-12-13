// What the page and the picker in the frame of an HTML file, spot's server/picker.ts, say to each
// other.
import * as v from "valibot";

export function pointMessage(on: boolean): { spot: "point"; on: boolean } {
  return { spot: "point", on };
}

export function reloadMessage(): { spot: "reload" } {
  return { spot: "reload" };
}

export function restoreMessage(scrolls: unknown): { spot: "restore"; scrolls: unknown } {
  return { spot: "restore", scrolls };
}

const Strings = v.array(v.string());
const Coordinate = v.pipe(v.number(), v.finite());

// The kinds that the picker's messages name by `spot`, which the page names by `kind`.
const FromPicker = v.union([
  v.pipe(
    v.object({ spot: v.literal("picked"), marks: Strings, shown: v.string() }),
    v.transform(({ marks, shown }) => ({ kind: "picked" as const, marks, shown })),
  ),
  v.pipe(
    v.object({
      spot: v.literal("selected"),
      first: Strings,
      last: Strings,
      text: v.string(),
      shown: v.string(),
      x: Coordinate,
      y: Coordinate,
    }),
    v.transform(({ first, last, text, shown, x, y }) => ({
      kind: "selected" as const,
      first,
      last,
      text,
      shown,
      x,
      y,
    })),
  ),
  v.pipe(
    v.object({ spot: v.literal("point"), on: v.literal(false) }),
    v.transform(() => ({ kind: "stopped" as const })),
  ),
  v.pipe(
    v.object({ spot: v.literal("used"), addresses: Strings }),
    v.transform(({ addresses }) => ({ kind: "used" as const, addresses })),
  ),
  v.pipe(
    v.object({
      spot: v.literal("place"),
      // A # alone, so that what follows the file's address names no other file.
      hash: v.union([v.literal(""), v.pipe(v.string(), v.startsWith("#"))]),
      scrolls: v.optional(v.unknown()),
    }),
    v.transform(({ hash, scrolls }) => ({ kind: "place" as const, hash, scrolls })),
  ),
]);

/**
 * `scrolls` is in a form that only the picker reads, which the page gives back by restoreMessage().
 */
export type Heard = v.InferOutput<typeof FromPicker>;

/** A message that a script of the file sent is none of the picker's, so the page leaves it be. */
export function heardOf(data: unknown): Heard | undefined {
  const heard = v.safeParse(FromPicker, data);
  return heard.success ? heard.output : undefined;
}
