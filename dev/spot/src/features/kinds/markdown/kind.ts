// What the page does for a Markdown file otherwise than for every file: it renders the file and its
// diff as GitHub does, and translates the rendered prose.
import type { Kind } from "../../sheet/kind";

export const markdown: Kind = {
  takes: () => {
    throw new Error("TODO(rn@ccpm): markdown.takes, by GitHub's extensions of Markdown");
  },
  file: () => {
    throw new Error("TODO(rn@ccpm): markdown.file, the rendered file and its Translate");
  },
  diff: () => {
    throw new Error("TODO(rn@ccpm): markdown.diff, the rendered diff and its Translate");
  },
};
