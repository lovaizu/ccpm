// Where a file's source is cut into the runs of whole lines that go to be translated, and where a
// run's translated lines go back: it's cut at each blank line, and a long run again before its least
// indented line, so that where a run ends rests on its own lines, not on where it lies in the file,
// and an edit sends again only the runs that it touches.

/** `linesFrom1` runs from the run's first line to its last, each counted from 1. */
export type Run = { text: string; linesFrom1: { start: number; end: number } };

/** `lines` stand in for the run's, as many as the run holds. */
export type TranslatedRun = { linesFrom1: Run["linesFrom1"]; lines: string[] };

// A run of more characters than this is long: its prose with its translation, in Japanese too, then
// fits the 8192 tokens that the mod's hooks/translate.ts lets Haiku answer with.
export const LONGEST_RUN = 2000;

/**
 * A blank line, of spaces alone, lies in no run. A long run is cut before the least indented of its
 * lines after its first, the one nearest its middle where several are, so that a part of a file
 * stays whole with the lines within it, and each piece that is still long is cut again. A run of
 * one line stays whole, however long.
 */
export function runsOf(lines: readonly string[]): Run[] {
  const runs: Run[] = [];
  let start = 0;
  lines.forEach((line, at) => {
    if (!isBlank(line)) return;
    runs.push(...runsBetween(lines, start, at));
    start = at + 1;
  });
  runs.push(...runsBetween(lines, start, lines.length));
  return runs;
}

function runsBetween(lines: readonly string[], start: number, end: number): Run[] {
  return end > start ? cutLong(lines.slice(start, end), start + 1) : [];
}

function isBlank(line: string): boolean {
  return line.trim() === "";
}

function indentOf(line: string): number {
  return line.length - line.trimStart().length;
}

function cutLong(lines: readonly string[], firstFrom1: number): Run[] {
  const text = lines.join("\n");
  if (text.length <= LONGEST_RUN || lines.length === 1) {
    return [{ text, linesFrom1: { start: firstFrom1, end: firstFrom1 + lines.length - 1 } }];
  }
  const at = cutAt(lines);
  return [...cutLong(lines.slice(0, at), firstFrom1), ...cutLong(lines.slice(at), firstFrom1 + at)];
}

function cutAt(lines: readonly string[]): number {
  const indents = lines.map(indentOf);
  const least = Math.min(...indents.slice(1));
  const middle = lines.length / 2;
  const cuts = indents.keys().filter((at) => at > 0 && indents[at] === least);
  return cuts.reduce((best, at) => (Math.abs(at - middle) < Math.abs(best - middle) ? at : best));
}

export function withRuns(lines: readonly string[], runs: readonly TranslatedRun[]): string[] {
  const shown = [...lines];
  for (const run of runs) shown.splice(run.linesFrom1.start - 1, run.lines.length, ...run.lines);
  return shown;
}
