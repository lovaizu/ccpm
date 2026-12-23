// Whether a translation of a JSON file names each of its parts by the same path as the file as
// written, so that a comment on a translated part, which names its path, reaches the part that the
// user meant, where a translated key would move it to another path.
import { type TranslatedRun, withRuns } from "../../sheet/runs";
import { type Value, valueOf } from "./parse";
import type { Step } from "./path";

function pathsOf(value: Value, steps: Step[] = []): Step[][] {
  if (value.type === "object") {
    return [
      steps,
      ...value.entries.flatMap((entry) => pathsOf(entry.value, [...steps, entry.key])),
    ];
  }
  if (value.type === "array") {
    return [steps, ...value.items.flatMap((item, index) => pathsOf(item, [...steps, index]))];
  }
  return [steps];
}

/** `translated` is undefined where the translation doesn't read as strict JSON. */
export function hasSamePaths(written: Value, translated: Value | undefined): boolean {
  return (
    translated !== undefined &&
    JSON.stringify(pathsOf(written)) === JSON.stringify(pathsOf(translated))
  );
}

// A file is read once for each run whose translation comes, and not again as each other run's
// comes, as a long file's runs would read it over for each.
const decided = new WeakMap<Value, Map<string, Promise<boolean>>>();

function keepsPathsWith(
  written: Value,
  lines: readonly string[],
  run: TranslatedRun,
): Promise<boolean> {
  const runs = decided.get(written) ?? new Map<string, Promise<boolean>>();
  decided.set(written, runs);
  const key = `${run.linesFrom1.start}\n${run.lines.join("\n")}`;
  const kept =
    runs.get(key) ??
    valueOf(withRuns(lines, [run]).join("\n")).then((value) => hasSamePaths(written, value));
  runs.set(key, kept);
  return kept;
}

/**
 * Each run's translation is judged in place among the file's lines as written, so that a run that
 * moves a part to another path stays as written while each other run reads translated.
 */
export async function runsKeepingPaths(
  written: Value,
  lines: readonly string[],
  runs: readonly TranslatedRun[],
): Promise<{ kept: TranslatedRun[]; moved: TranslatedRun[] }> {
  const keeps = await Promise.all(runs.map((run) => keepsPathsWith(written, lines, run)));
  return {
    kept: runs.filter((_, at) => keeps[at]),
    moved: runs.filter((_, at) => !keeps[at]),
  };
}
