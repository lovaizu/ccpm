import { languageIdOf } from "../../sheet/highlight";
import type { Kind } from "../../sheet/kind";
import { translatesDiff, translatesFile } from "../../sheet/translatedSource";

export const code: Kind = {
  takes: (path) => languageIdOf(path) !== undefined,
  file: translatesFile,
  diff: translatesDiff,
};
