import * as v from "../packages/valibot.js";

export const MARK = "data-spot-at";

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

export function marksMessage(
  marks: readonly string[],
  source: string,
): { spot: "marks"; marks: readonly string[]; source: string } {
  return { spot: "marks", marks, source };
}

export function revealMessage(mark: string): { spot: "reveal"; mark: string } {
  return { spot: "reveal", mark };
}

const Strings = v.array(v.string());
const Coordinate = v.pipe(v.number(), v.finite());

const DrawnText = v.object({
  text: v.string(),
  headingLevel: v.optional(v.picklist([1, 2, 3, 4, 5, 6])),
});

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
    v.object({ spot: v.literal("showing"), marks: Strings }),
    v.transform(({ marks }) => ({ kind: "showing" as const, marks })),
  ),
  v.pipe(
    v.object({ spot: v.literal("used"), addresses: Strings }),
    v.transform(({ addresses }) => ({ kind: "used" as const, addresses })),
  ),
  v.pipe(
    v.object({
      spot: v.literal("place"),
      hash: v.union([v.literal(""), v.pipe(v.string(), v.startsWith("#"))]),
      scrolls: v.optional(v.unknown()),
    }),
    v.transform(({ hash, scrolls }) => ({ kind: "place" as const, hash, scrolls })),
  ),
]);

export type FromPicker = v.InferOutput<typeof FromPicker>;

export function fromPickerOf(data: unknown): FromPicker | undefined {
  const read = v.safeParse(FromPicker, data);
  return read.success ? read.output : undefined;
}

const Scroll = v.object({
  at: v.array(v.pipe(v.number(), v.integer())),
  left: v.pipe(v.number(), v.finite()),
  top: v.pipe(v.number(), v.finite()),
});

export type Scroll = v.InferOutput<typeof Scroll>;

const FromPage = v.variant("spot", [
  v.object({ spot: v.literal("point"), on: v.boolean() }),
  v.object({ spot: v.literal("reload") }),
  v.object({ spot: v.literal("restore"), scrolls: v.array(Scroll) }),
  v.object({ spot: v.literal("translate"), on: v.boolean() }),
  v.object({
    spot: v.literal("translations"),
    translations: v.array(v.object({ text: v.string(), translation: v.string() })),
  }),
  v.object({ spot: v.literal("marks"), marks: Strings, source: v.string() }),
  v.object({ spot: v.literal("reveal"), mark: v.string() }),
]);

export type ToPicker = v.InferOutput<typeof FromPage>;

export function toPickerOf(data: unknown): ToPicker | undefined {
  const read = v.safeParse(FromPage, data);
  return read.success ? read.output : undefined;
}
