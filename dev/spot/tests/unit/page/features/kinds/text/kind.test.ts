import "../../../browser";
import { expect, test } from "bun:test";
import { text } from "../../../../../../src/features/kinds/text/kind";

test.each([["docs/notes.txt"], ["logs/run.log"], ["NOTES"], ["src/a.zig"]])(
  "Given a file named %s, when the page asks the text kind, then it takes the file",
  (path) => {
    expect(text.takes(path)).toBe(true);
  },
);
