// Which files are code, which the page shows as every file, its comments and prose values in the
// page's language on Translate, and which no wider kind then takes.
import { languageIdOf } from "../../sheet/highlight";
import type { Kind } from "../../sheet/kind";
import { translatesDiff, translatesFile } from "../../sheet/translatedSource";

export const code: Kind = {
  takes: (path) => languageIdOf(path) !== undefined,
  file: translatesFile,
  diff: translatesDiff,
};
