// Whether a translation of a JSON file names each of its parts by the same path as the file as
// written, so that a comment on a translated part, which names its path, reaches the part that the
// user meant, where a translated key would move it to another path.
import type { Value } from "./parse";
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
