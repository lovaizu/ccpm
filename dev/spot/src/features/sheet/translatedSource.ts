// How a file's source and its diff read in the page's language: each run of the source that holds a
// letter goes to be translated in the form "source", whatever its language, as Haiku keeps the prose
// that is in the page's language already, and each line of a run shows from the run's translation
// once it has come, or as written until then, where the run holds no letter, or where its
// translation doesn't fit into the line.
import { createMemo } from "solid-js";
import { writtenIn } from "../../i18n/written";
import type { Diff } from "../../state/pullRequest";
import { translationOf } from "../../state/translations";
import type { Kind } from "./kind";
import { sidesOfDiff } from "./patch";
import { runsOf, type TranslatedRun, withRuns } from "./runs";
import { diffDrawnFrom } from "./translatedDiff";

/** Read where a component runs, as it reads each run's translation again as it comes. */
export function translatedRunsOf(lines: readonly string[]): TranslatedRun[] {
  return runsOf(lines).flatMap((run) => {
    if (writtenIn([run.text]) === undefined) return [];
    const translation = translationOf(run.text, "source");
    return translation === undefined
      ? []
      : [{ linesFrom1: run.linesFrom1, lines: translation.split("\n") }];
  });
}

/** Read where a component runs, as it reads each run's translation again as it comes. */
export function translatedLinesOf(lines: readonly string[]): string[] {
  return withRuns(lines, translatedRunsOf(lines));
}

/** For a kind's `file`. */
export const translatesFile = ((handed) => {
  const shown = createMemo(() =>
    handed.translated() ? translatedLinesOf(handed.lines()) : undefined,
  );
  return { translates: () => true, shown };
}) satisfies Kind["file"];

/**
 * For the part of a kind's `file` that shows the Source view, where the kind renders the file too.
 * No run goes to be translated while the file shows rendered, as its lines then show nowhere.
 */
export const translatesSourceView = ((handed) =>
  translatesFile({
    ...handed,
    translated: () => handed.translated() && !handed.rendered(),
  })) satisfies Kind["file"];

// The end of a file's last line starts no line of its own.
function linesIn(text: string): string[] {
  return text.replace(/\n$/, "").split("\n");
}

/**
 * Undefined for a diff that holds neither side's file whole, as one too large, whose lines no run
 * of a side's file holds.
 */
export function translatedDiffOf(diff: Diff): Diff | undefined {
  const sides = sidesOfDiff(diff);
  if (sides === undefined) return undefined;
  return diffDrawnFrom(diff, {
    old: translatedLinesOf(linesIn(sides.old)),
    new: translatedLinesOf(linesIn(sides.new)),
  });
}

/** For a kind's `diff`, or the part of it that shows the diff's lines. */
export const translatesDiff = ((handed) => {
  const shown = createMemo(() =>
    handed.translated() ? translatedDiffOf(handed.diff()) : undefined,
  );
  return { translates: () => sidesOfDiff(handed.diff()) !== undefined, shown };
}) satisfies Kind["diff"];
