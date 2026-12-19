// How the page names the place that a comment or a thread is on, as spot's hooks/commands.ts names it
// in the prompt to the session, in English whatever the page's language, and a cell by its text as
// well, which the page marks in place of naming it.
import { t } from "../../i18n/language";
import type { LineRange, Thread } from "../../state/feedback";

export function nameOf(range: LineRange | undefined): string {
  const { head, path } = namePartsOf(range);
  return head + path;
}

// A JSON part's path apart from the rest of its name, which the lane cuts short from its start where
// it's long, as its last steps name the part; every language's name puts the path last.
export function namePartsOf(range: LineRange | undefined): { head: string; path: string } {
  if (range === undefined) return { head: t("place.file"), path: "" };
  const cell = range.cell;
  if (cell !== undefined) {
    const head =
      cell.header === ""
        ? t("place.column", range.start, cell.column)
        : t("place.cell", range.start, cell.header);
    return { head, path: "" };
  }
  const lines =
    range.start === range.end
      ? t("place.line", range.start)
      : t("place.lines", range.start, range.end);
  if (range.jsonPath !== undefined) {
    return { head: t("place.json", lines, ""), path: range.jsonPath };
  }
  const head =
    range.side === undefined ? lines : t("place.side", lines, t(`place.${range.side}`));
  return { head, path: "" };
}

export function nameOfThread(thread: Thread): string {
  return thread.path === undefined ? t("place.question") : nameOf(thread.lines);
}
