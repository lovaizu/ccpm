import "../../../browser";
import { expect, test } from "bun:test";
import { code } from "../../../../../../src/features/kinds/code/kind";

test("Given a file in a language whose grammar the page carries, when the page asks the code kind, then it takes the file", () => {
  expect(code.takes("src/a.ts")).toBe(true);
});

test("Given a file in a language whose grammar the page doesn't carry, when the page asks the code kind, then it leaves the file", () => {
  expect(code.takes("src/a.zig")).toBe(false);
});
