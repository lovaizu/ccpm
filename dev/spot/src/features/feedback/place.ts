// How the page names the place that a comment or a thread is on, as the prompt to the session names
// it too, in spot's hooks/commands.ts, which names it in English whatever the page's language.
import { t } from "../../i18n/language";
import type { LineRange } from "../../state/feedback";

/**
 * Gives `line 5` or `lines 5-9` for `range`, or `the file` where it's undefined, in the language in
 * use.
 */
export function nameOf(range: LineRange | undefined): string {
  if (range === undefined) return t("place.file");
  return range.start === range.end
    ? t("place.line", range.start)
    : t("place.lines", range.start, range.end);
}
