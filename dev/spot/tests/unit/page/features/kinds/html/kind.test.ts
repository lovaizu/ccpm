import "../../../browser";
import { expect, test } from "bun:test";
import { html } from "../../../../../../src/features/kinds/html/kind";

test.each<[string, string, boolean]>([
  ["docs/deck.html", "takes", true],
  ["docs/DECK.HTM", "takes", true],
  ["docs/guide.md", "leaves", false],
])(
  "Given a file named %s, when the page asks the HTML kind, then it %s the file",
  (path, _says, takes) => {
    expect(html.takes(path)).toBe(takes);
  },
);
