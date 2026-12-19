// How the page names the place that a comment or a thread is on, as spot's hooks/commands.ts names it
// in the prompt to the session, in English whatever the page's language, and a cell by its text as
// well, which the page marks in place of naming it.
import { t } from "../../i18n/language";
import type { LineRange, Thread } from "../../state/feedback";

export function nameOf(range: LineRange | undefined): string {
  // TODO(rn@ccpm): a part of a JSON file named by its jsonPath after its lines, as "lines 5-9,
  // values[2]" in English and "5〜9 行目の values[2]" in Japanese.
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

export function nameOfThread(thread: Thread): string {
  return thread.path === undefined ? t("place.question") : nameOf(thread.lines);
}
