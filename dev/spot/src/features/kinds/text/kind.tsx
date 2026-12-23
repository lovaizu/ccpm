// Which files are text that no other kind takes, which the page shows as every file, its prose in
// the page's language on Translate.
import type { Kind } from "../../sheet/kind";
import { translatesDiff, translatesFile } from "../../sheet/translatedSource";

export const text: Kind = {
  takes: () => true,
  file: translatesFile,
  diff: translatesDiff,
};
