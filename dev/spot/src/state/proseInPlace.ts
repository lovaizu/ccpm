// How the translations of a run's prose take the prose's places in its lines, so that all beside the
// prose, such as code, keys, and quotes, stays the file's own.

/** `prose` as its line holds it, on the line `lineNumber` of its run, counted from 1. */
export type ProseTranslation = {
  lineNumber: number;
  prose: string;
  translation: string;
  isMisnumbered?: boolean;
};

function canStandInLine({ translation }: ProseTranslation): boolean {
  // A blank would take the prose off the line, and a break would set each line of the file after it
  // beside another number.
  return translation.trim() !== "" && !translation.includes("\n");
}

function placedIn(line: string, translations: readonly ProseTranslation[]): string | undefined {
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
  return isInDoubt || left.size > 0 ? undefined : shown;
}

// A line whose translations leave in doubt what they replace stays as written, as a guess could
// change its code or its key unseen.
export function withProseTranslated(
  source: string,
  translations: readonly ProseTranslation[],
): { shown: string; isWhole: boolean } {
  const lines = source.split("\n");
  let isWhole = true;
  for (const [lineNumber, ofLine] of Map.groupBy(translations, (each) => each.lineNumber)) {
    const written = lines[lineNumber - 1];
    if (written === undefined) {
      isWhole = false;
      continue;
    }
    const placed = placedIn(written, ofLine);
    if (placed === undefined) isWhole = false;
    // So that a misnumbered piece never takes from a line what its own pieces show.
    const rightlyNumbered = ofLine.filter(({ isMisnumbered }) => !isMisnumbered);
    lines[lineNumber - 1] = placed ?? placedIn(written, rightlyNumbered) ?? written;
  }
  return { shown: lines.join("\n"), isWhole };
}
