// What the page and the picker in the frame of an HTML file, spot's server/picker.ts, say to each
// other, and the mark on each tag of the file.
import * as v from "../packages/valibot.js";

/**
 * Where an element starts in its file's source, its line and column each counted from 1, as parse5
 * counts them and the page's features/kinds/html/htmlLines.ts reads them.
 */
export const MARK = "data-spot-at";

// The attribute of the picker's <script> element that carries the source of the HTML file, as the
// file was when the server read it, so that a pick names the version of the file that the frame
// shows.
export const SHOWN = "data-spot-shown";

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

export function translateMessage(on: boolean): { spot: "translate"; on: boolean } {
  return { spot: "translate", on };
}

export function translationsMessage(translations: readonly Translated[]): {
  spot: "translations";
  translations: readonly Translated[];
} {
  return { spot: "translations", translations };
}

const Strings = v.array(v.string());
const Coordinate = v.pipe(v.number(), v.finite());

const DrawnText = v.object({
  text: v.string(),
  headingLevel: v.optional(v.picklist([1, 2, 3, 4, 5, 6])),
});

/** `text` is the HTML of one block of the text that the frame draws. */
export type DrawnText = v.InferOutput<typeof DrawnText>;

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
    v.object({ spot: v.literal("texts"), texts: v.array(DrawnText) }),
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

const Scroll = v.object({
  at: v.array(v.pipe(v.number(), v.integer())),
  left: v.pipe(v.number(), v.finite()),
  top: v.pipe(v.number(), v.finite()),
});

export type Scroll = v.InferOutput<typeof Scroll>;

// The frame hears the file's own messages too, which name none of these.
const FromPage = v.variant("spot", [
  v.object({ spot: v.literal("point"), on: v.boolean() }),
  v.object({ spot: v.literal("reload") }),
  v.object({ spot: v.literal("restore"), scrolls: v.array(Scroll) }),
  v.object({ spot: v.literal("translate"), on: v.boolean() }),
  v.object({
    spot: v.literal("translations"),
    translations: v.array(v.object({ text: v.string(), translation: v.string() })),
  }),
]);

export type ToPicker = v.InferOutput<typeof FromPage>;

export function toPickerOf(data: unknown): ToPicker | undefined {
  const heard = v.safeParse(FromPage, data);
  return heard.success ? heard.output : undefined;
}
