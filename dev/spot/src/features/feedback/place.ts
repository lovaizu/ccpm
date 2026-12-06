// How the page names the place that a comment or a thread is on, a question on no file among them, as the prompt to the session names
// it too, in spot's hooks/commands.ts, which names it in English whatever the page's language, and a
// cell by its text as well, which the page marks in place of naming it.
import { t } from "../../i18n/language";
import type { LineRange, Thread } from "../../state/feedback";

/**
 * Gives `line 5` or `lines 5-9` for `range`, `lines 5-9 of the old side` for lines of the pull
 * request's diff, `line 5, column "Role"` for a cell of a table on it, by its column's number where
 * its header is empty, or `the file` where it's undefined, in the language in use.
 */
export function nameOf(range: LineRange | undefined): string {
  if (range === undefined) return t("place.file");
  const cell = range.cell;
  if (cell !== undefined) {
    return cell.header === ""
      ? t("place.column", range.start, cell.column)
      : t("place.cell", range.start, cell.header);
  }
  const lines =
    range.start === range.end
      ? t("place.line", range.start)
      : t("place.lines", range.start, range.end);
  return range.side === undefined ? lines : t("place.side", lines, t(`place.${range.side}`));
}

/**
 * Gives the name of the place that `thread` is on, as nameOf() gives it for its lines, or `your
 * question` for a question on no file, in the language in use.
 */
export function nameOfThread(thread: Thread): string {
  return thread.path === undefined ? t("place.question") : nameOf(thread.lines);
}
