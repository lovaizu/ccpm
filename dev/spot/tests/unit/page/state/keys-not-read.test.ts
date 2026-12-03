import "../browser";
import { expect, test } from "bun:test";
import { actionOf, keysShown } from "../../../../src/state/keys";

test("Given the keys not read yet, when Enter is pressed, then it does nothing and no key is shown", () => {
  expect([actionOf(new KeyboardEvent("keydown", { key: "Enter" })), keysShown()]).toEqual([
    undefined,
    { send: [], newline: [] },
  ]);
});
