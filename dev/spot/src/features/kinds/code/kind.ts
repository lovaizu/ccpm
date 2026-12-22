// Which files are code, which the page shows as every file, its comments and prose values in the
// page's language on Translate, and which no wider kind then takes.
import { languageIdOf } from "../../sheet/highlight";
import type { Kind } from "../../sheet/kind";
import { shownTranslated, translatesDiff } from "../../sheet/translatedSource";

export const code: Kind = {
  takes: (path) => languageIdOf(path) !== undefined,
  file: (handed) => ({
    translates: () => true,
    shown: shownTranslated(handed.lines, handed.translated),
  }),
  diff: translatesDiff,
};
