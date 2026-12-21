// Whether a translation of a JSON file names each of its parts by the same path as the file as
// written, so that a comment on a translated part, which names its path, reaches the part that the
// user meant, where a translated key would move it to another path.
import type { Value } from "./parse";

/** `translated` is undefined where the translation doesn't read as strict JSON. */
export function hasSamePaths(_written: Value, _translated: Value | undefined): boolean {
  // TODO(rn@ccpm): task 003 compares the paths of both, in their order.
  throw new Error("spot: not built: samePaths.hasSamePaths");
}
