// Which files are code, which the page shows as every file, and which no wider kind then takes.
import { languageIdOf } from "../../sheet/highlight";
import type { Kind } from "../../sheet/kind";

export const code: Kind = {
  takes: (path) => languageIdOf(path) !== undefined,
  // TODO(rn@ccpm): task 004 gives the file a Translate whose lines show by
  // sheet/translatedSource.ts's translatedLinesOf(), and task 005 its diff by translatedDiffOf().
};
