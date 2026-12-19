// How the page names the place that a comment or a thread is on, as spot's hooks/commands.ts names it
// in the prompt to the session, in English whatever the page's language, and a cell by its text as
// well, which the page marks in place of naming it.
import { t } from "../../i18n/language";
import type { LineRange, Thread } from "../../state/feedback";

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
  if (range.jsonPath !== undefined) return t("place.json", lines, range.jsonPath);
  return range.side === undefined ? lines : t("place.side", lines, t(`place.${range.side}`));
}

export function nameOfThread(thread: Thread): string {
  return thread.path === undefined ? t("place.question") : nameOf(thread.lines);
}
