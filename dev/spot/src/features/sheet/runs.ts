// Where a file's source is cut into the runs of whole lines that go to be translated: at each
// blank line, and a long run again before its least indented line, so that where a run ends rests
// on its own lines, not on where it lies in the file, and an edit sends again only the runs that it
// touches.

/** `linesFrom1` runs from the run's first line to its last, each counted from 1. */
export type Run = { text: string; linesFrom1: { start: number; end: number } };

// A run of more characters than this is long: its translation, in Japanese too, then fits the 4096
// tokens that the mod's hooks/translate.ts lets Haiku answer with.
export const LONGEST_RUN = 2000;

/**
 * A blank line, of spaces alone, lies in no run. A long run is cut before the least indented of its
 * lines after its first, the one nearest its middle where several are, so that a part of a file
 * stays whole with the lines within it, and each piece that is still long is cut again. A run of
 * one line stays whole, however long.
 */
export function runsOf(_lines: readonly string[]): Run[] {
  // TODO(rn@ccpm): task 003 cuts the source into its runs.
  throw new Error("spot: not built: runs.runsOf");
}
