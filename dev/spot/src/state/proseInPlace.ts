// How the translations of a run's prose take the prose's places in its lines, so that all beside the
// prose, such as code, keys, and quotes, stays the file's own.

/** `prose` as its line holds it, on the line `lineNumber` of its run, counted from 1. */
export type ProseTranslation = {
  lineNumber: number;
  prose: string;
  translation: string;
  isMisnumbered?: boolean;
  isGivenBack?: boolean;
};

export type FitsLine = (written: string, shown: string) => boolean;

const STRING_AT_ITS_ENDS = /^(\s*(?:"(?:[^"\\]|\\.)*"\s*:\s*)?")(?:[^"\\]|\\.)*(",?\s*)$/;
const QUOTED_AT_AN_END = /^\p{Quotation_Mark}|\p{Quotation_Mark}$/u;
const MARK = String.raw`[^\p{L}\p{N}\s]`;
const MARKS_AT_ITS_ENDS = new RegExp(`^(\\s*(?:${MARK}+\\s+)*).*?((?:\\s+${MARK}+)*\\s*)$`, "su");

function withoutMarks(text: string, opening: string, closing: string): string {
  const marksIn = (end: string) => (end.match(/\S+/g) ?? []).map((mark) => RegExp.escape(mark));
  // A mark that runs on into another is one of the words' own, such as ** after a list's *.
  const atStart = marksIn(opening).map((mark) => `(?:${mark}(?!${MARK})\\s*)?`);
  const atEnd = marksIn(closing).map((mark) => `(?:\\s*${mark})?`);
  return text
    .replace(new RegExp(`^${atStart.join("")}`, "u"), "")
    .replace(new RegExp(`${atEnd.join("")}$`, "u"), "");
}

// Haiku at times copies what stands around the words with the prose, such as a string's key and
// quotes or a comment's mark, and translates the words alone.
function withinItsEnds(piece: ProseTranslation): ProseTranslation {
  const text = piece.translation.trim();
  if (text === "") return piece;
  const isStringsText = STRING_AT_ITS_ENDS.test(piece.prose) && !QUOTED_AT_AN_END.test(text);
  const translation = piece.prose.replace(
    isStringsText ? STRING_AT_ITS_ENDS : MARKS_AT_ITS_ENDS,
    (_, opening: string, closing: string) => {
      const words = isStringsText
        ? text.replace(/\\.|"/g, (found) => (found === '"' ? '\\"' : found))
        : withoutMarks(text, opening, closing);
      return `${opening}${words}${closing}`;
    },
  );
  return { ...piece, translation };
}

const byLine = (translations: readonly ProseTranslation[]) =>
  Map.groupBy(translations.map(withinItsEnds), ({ lineNumber }) => lineNumber);

function canStandInLine({ translation }: ProseTranslation): boolean {
  // A blank would take the prose off the line, and a break would set each line of the file after it
  // beside another number.
  return translation.trim() !== "" && !translation.includes("\n");
}

function placedIn(
  line: string,
  translations: readonly ProseTranslation[],
  fits: FitsLine | undefined,
): string | undefined {
  if (translations.length === 0) return line;
  if (!translations.every(canStandInLine)) return undefined;
  // The longest first, as one piece of prose may start another.
  const longestFirst = translations
    .map(({ prose }) => prose)
    .toSorted((one, other) => other.length - one.length);
  const anyProse = new RegExp(longestFirst.map((prose) => RegExp.escape(prose)).join("|"), "g");
  const left = new Set(translations);
  let isInDoubt = false;
  const shown = line.replace(anyProse, (prose) => {
    const next = left.values().find((each) => each.prose === prose);
    if (next === undefined) {
      isInDoubt = true;
      return prose;
    }
    left.delete(next);
    return next.translation;
  });
  return isInDoubt || left.size > 0 || fits?.(line, shown) === false ? undefined : shown;
}

type LineShown = { shown: string; translated: number; isWhole: boolean };

// Prose given back as written counts for nothing, so that it never takes a translation's place.
const translatedAmong = (translations: readonly ProseTranslation[]) =>
  translations.filter(({ prose, translation }) => translation.trim() !== prose.trim()).length;

function lineShown(
  written: string,
  translations: readonly ProseTranslation[],
  fits: FitsLine | undefined,
): LineShown {
  const shown = placedIn(written, translations, fits);
  if (shown !== undefined) {
    return { shown, translated: translatedAmong(translations), isWhole: true };
  }
  // So that a misnumbered piece never takes from a line what its own pieces show.
  const rightlyNumbered = translations.filter(({ isMisnumbered }) => !isMisnumbered);
  const byOwn = placedIn(written, rightlyNumbered, fits);
  return byOwn === undefined
    ? { shown: written, translated: 0, isWhole: false }
    : { shown: byOwn, translated: translatedAmong(rightlyNumbered), isWhole: false };
}

/**
 * A line whose translations leave in doubt what they replace stays as written, as a guess could
 * change its code or its key unseen. `earlier` are those of a reply before, so that no line that it
 * translated goes back to the original where a later one gives less.
 */
export function withProseTranslated(
  source: string,
  translations: readonly ProseTranslation[],
  {
    earlier = [],
    fits,
  }: { earlier?: readonly ProseTranslation[]; fits?: FitsLine | undefined } = {},
): { shown: string; isWhole: boolean } {
  const now = byLine(translations);
  const before = byLine(earlier);
  const lines = source.split("\n").map((written, at) => {
    const later = lineShown(written, now.get(at + 1) ?? [], fits);
    const former = lineShown(written, before.get(at + 1) ?? [], fits);
    const best = later.translated >= former.translated ? later : former;
    // A translation that didn't fit tells that the line holds prose, whatever the other reply gave.
    return best.translated > 0 ? best : { ...best, isWhole: later.isWhole && former.isWhole };
  });
  const isEachInSource = translations.every(
    ({ lineNumber }) => lineNumber >= 1 && lineNumber <= lines.length,
  );
  return {
    shown: lines.map(({ shown }) => shown).join("\n"),
    isWhole: isEachInSource && lines.every(({ isWhole }) => isWhole),
  };
}
