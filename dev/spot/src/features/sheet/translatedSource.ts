// How a file's source and its diff read in the page's language: each run of the source goes to be
// translated in the form "source", and each of its lines shows from the run's translation once it
// has come, or as written until then, where the prose is in the page's language already, or where
// it came with another number of lines.
import type { Diff } from "../../state/pullRequest";

/** Read where a component runs, as it reads each run's translation again as it comes. */
export function translatedLinesOf(_lines: readonly string[]): string[] {
  // TODO(rn@ccpm): task 003 shows each line from its run's translation, by runs.ts and
  // state/translations.ts.
  throw new Error("spot: not built: translatedSource.translatedLinesOf");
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
