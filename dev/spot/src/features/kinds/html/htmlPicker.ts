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

/** `text` is the text that the picker handed, which `translation` takes the place of. */
export type Translated = { text: string; translation: string };

export function translateMessage(_on: boolean): { spot: "translate"; on: boolean } {
  // TODO(rn@ccpm): task 006 asks the picker for the text that the frame draws, or for it as written.
  throw new Error("spot: not built: htmlPicker.translateMessage");
}

export function translationsMessage(_translations: readonly Translated[]): {
  spot: "translations";
  translations: readonly Translated[];
} {
  // TODO(rn@ccpm): task 006 hands the picker each translation that came.
  throw new Error("spot: not built: htmlPicker.translationsMessage");
}

const Strings = v.array(v.string());
const Coordinate = v.pipe(v.number(), v.finite());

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
  // Each block of the text that the frame draws, as the picker hands it to be translated.
  v.pipe(
    v.object({ spot: v.literal("texts"), texts: Strings }),
    v.transform(({ texts }) => ({ kind: "texts" as const, texts })),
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
