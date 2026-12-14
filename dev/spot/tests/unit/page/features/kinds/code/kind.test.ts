import { expect, test } from "bun:test";
import { code } from "../../../../../../src/features/kinds/code/kind";

test.todo.each<[string, string, boolean]>([
  ["src/a.ts", "takes", true],
  ["config/settings.yaml", "takes", true],
  ["Dockerfile", "takes", true],
  ["docs/notes.txt", "leaves", false],
  ["src/a.zig", "leaves", false],
])(
  "Given a file named %s, when the page asks the code kind, then it %s the file",
  (path, _says, takes) => {
    expect(code.takes(path)).toBe(takes);
  },
);
