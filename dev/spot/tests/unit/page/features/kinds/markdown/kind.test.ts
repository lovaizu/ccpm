import "../../../browser";
import { expect, test } from "bun:test";
import { markdown } from "../../../../../../src/features/kinds/markdown/kind";

test.each(["docs/guide.md", "docs/GUIDE.MARKDOWN"])(
  "Given a file named %s, of an extension that GitHub renders as Markdown, in upper or lower case, when the page asks the Markdown kind, then it takes the file",
  (path) => {
    expect(markdown.takes(path)).toBe(true);
  },
);

test("Given a file of another extension, when the page asks the Markdown kind, then it leaves the file", () => {
  expect(markdown.takes("docs/deck.html")).toBe(false);
});
