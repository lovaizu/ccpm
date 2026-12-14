import "../../../browser";
import { expect, test } from "bun:test";
import { html } from "../../../../../../src/features/kinds/html/kind";

test.each(["docs/deck.html", "docs/DECK.HTM"])(
  "Given a file named %s, of an extension that a browser opens as HTML, in upper or lower case, when the page asks the HTML kind, then it takes the file",
  (path) => {
    expect(html.takes(path)).toBe(true);
  },
);

test("Given a file of another extension, when the page asks the HTML kind, then it leaves the file", () => {
  expect(html.takes("docs/guide.md")).toBe(false);
});
