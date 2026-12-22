// Which files are text that no other kind takes, which the page shows as every file, its prose in
// the page's language on Translate.
import type { Kind } from "../../sheet/kind";
import { shownTranslated, translatesDiff } from "../../sheet/translatedSource";

export const text: Kind = {
  takes: () => true,
  file: (handed) => ({
    translates: () => true,
    shown: shownTranslated(handed.lines, handed.translated),
  }),
  diff: translatesDiff,
};
