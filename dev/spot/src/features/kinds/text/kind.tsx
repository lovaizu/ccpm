import type { Kind } from "../../sheet/kind";
import { translatesDiff, translatesFile } from "../../prose/translatedSource";

export const text: Kind = {
  takes: () => true,
  file: translatesFile,
  diff: translatesDiff,
};
