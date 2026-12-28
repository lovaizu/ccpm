import type { Kind } from "../../sheet/kind";
import { translatesDiff, translatesFile } from "../../sheet/translatedSource";

export const text: Kind = {
  takes: () => true,
  file: translatesFile,
  diff: translatesDiff,
};
