// Which files are text that no other kind takes, which the page shows as every file, its prose in
// the page's language on Translate.
import type { Kind } from "../../sheet/kind";
import { shownTranslated } from "../../sheet/translatedSource";

export const text: Kind = {
  takes: () => true,
  // TODO(rn@ccpm): task 005 gives the file's diff a Translate by translatedDiffOf().
  file: (handed) => ({
    translates: () => true,
    shown: shownTranslated(handed.lines, handed.translated),
  }),
};
