import "../../../browser";
import { expect, test } from "bun:test";
import { markdown } from "../../../../../../src/features/kinds/markdown/kind";

test.each<[string, string, boolean]>([
  ["docs/guide.md", "takes", true],
  ["docs/GUIDE.MARKDOWN", "takes", true],
  ["docs/deck.html", "leaves", false],
])(
  "Given a file named %s, when the page asks the Markdown kind, then it %s the file",
  (path, _says, takes) => {
    expect(markdown.takes(path)).toBe(takes);
  },
);
