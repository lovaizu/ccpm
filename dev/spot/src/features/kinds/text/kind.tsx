// What the page does for a text file that isn't code otherwise than for every file: it translates
// the file's paragraphs.
import { textElementsOf } from "../../sheet/element";
import type { Body, Kind } from "../../sheet/kind";
import FileText from "./FileText";

export const text: Kind = {
  takes: () => true,
  // A text file shows its lines as written, and by its paragraphs only while translated, as only a
  // paragraph goes to Haiku whole.
  // TODO(rn@ccpm): task 004 shows a text file translated by its lines, as a code file, by
  // sheet/translatedSource.ts, and removes FileText.tsx, sheet/textBlocks.ts, and the form "text";
  // task 005 gives its diff a Translate by translatedDiffOf().
  file: (handed) => {
    const paragraphs: Body = (selected, onPick) => (
      <FileText path={handed.path} lines={handed.lines()} selected={selected()} onPick={onPick} />
    );
    return {
      translates: () => true,
      look: () => (handed.translated() ? "rendered" : "written"),
      body: () => (handed.translated() ? paragraphs : undefined),
      elements: () => (handed.translated() ? textElementsOf(handed.lines()) : undefined),
    };
  },
};
