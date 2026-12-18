import "../../../browser";
import { expect, test } from "bun:test";
import { text } from "../../../../../../src/features/kinds/text/kind";

test("Given any file, when the page asks the text kind, then it takes the file", () => {
  expect(text.takes("NOTES")).toBe(true);
});
