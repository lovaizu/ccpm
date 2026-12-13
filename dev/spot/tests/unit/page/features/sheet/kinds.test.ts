import { expect, test } from "bun:test";
import { type FileKind, kindOf } from "../../../../../src/features/sheet/kinds";

test.each<[string, FileKind]>([
  ["docs/guide.md", "markdown"],
  ["docs/GUIDE.MARKDOWN", "markdown"],
  ["docs/deck.html", "html"],
  ["docs/DECK.HTM", "html"],
  ["src/a.ts", "code"],
  ["config/settings.yaml", "code"],
  ["Dockerfile", "code"],
  ["docs/notes.txt", "text"],
  ["logs/run.log", "text"],
  ["NOTES", "text"],
  ["src/a.zig", "text"],
])("Given a file named %s, when the page reads its kind, then it is %s", (path, kind) => {
  expect(kindOf(path)).toBe(kind);
});
