// Which files are code, which the page shows as every file, its comments and prose values in the
// page's language on Translate, and which no wider kind then takes.
import { languageIdOf } from "../../sheet/highlight";
import type { Kind } from "../../sheet/kind";
import { shownTranslated } from "../../sheet/translatedSource";

export const code: Kind = {
  takes: (path) => languageIdOf(path) !== undefined,
  // TODO(rn@ccpm): task 005 gives the file's diff a Translate by translatedDiffOf().
  file: (handed) => ({
    translates: () => true,
    shown: shownTranslated(handed.lines, handed.translated),
  }),
};
