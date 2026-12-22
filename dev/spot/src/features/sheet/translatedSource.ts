// How a file's source and its diff read in the page's language: each run of the source that holds a
// letter goes to be translated in the form "source", whatever its language, as Haiku keeps the prose
// that is in the page's language already, and each line of a run shows from the run's translation
// once it has come, or as written until then, where the run holds no letter, or where its
// translation names a line outside the run, or one line twice.
import { writtenIn } from "../../i18n/written";
import type { Diff } from "../../state/pullRequest";
import { translationOf } from "../../state/translations";
import { runsOf, type TranslatedRun, withRuns } from "./runs";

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

/**
 * Undefined for a diff that holds neither side's file whole, as one too large, whose lines no run
 * of a side's file holds.
 */
export function translatedDiffOf(_diff: Diff): Diff | undefined {
  // TODO(rn@ccpm): task 005 translates each side's file, as patch.ts's sidesOfDiff() gives it, by
  // translatedLinesOf(), and draws the diff from both by translatedDiff.ts.
  throw new Error("spot: not built: translatedSource.translatedDiffOf");
}
