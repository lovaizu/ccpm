// What the page does for a text file that isn't code otherwise than for every file: it translates
// the file's paragraphs.
import type { Kind } from "../../sheet/kind";

export const text: Kind = {
  takes: () => {
    throw new Error("TODO(rn@ccpm): text.takes, every file");
  },
  file: () => {
    throw new Error("TODO(rn@ccpm): text.file, the paragraphs while translated, and Translate");
  },
};
