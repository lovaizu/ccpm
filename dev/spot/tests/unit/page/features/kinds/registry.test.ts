import "../../browser";
import { expect, test } from "bun:test";
import { code } from "../../../../../src/features/kinds/code/kind";
import { html } from "../../../../../src/features/kinds/html/kind";
import { json } from "../../../../../src/features/kinds/json/kind";
import { markdown } from "../../../../../src/features/kinds/markdown/kind";
import { kindOf } from "../../../../../src/features/kinds/registry";
import { text } from "../../../../../src/features/kinds/text/kind";
import type { Kind } from "../../../../../src/features/sheet/kind";

// A Markdown and an HTML file each have a language whose grammar the page carries too, so code
// would take them where it came first, as JSON has, and text takes every file.
const holds = [
  "Given a file named %s, when the page asks the kinds in turn, then the %s kind holds it",
  (path: string, _name: string, kind: Kind) => {
    expect(kindOf(path)).toBe(kind);
  },
] as const;

test.each<[string, string, Kind]>([
  ["docs/guide.md", "Markdown", markdown],
  ["docs/deck.html", "HTML", html],
])(...holds);

// TODO(rn@ccpm): task 003 builds json.takes, which these cases reach, and moves them back into the
// cases above, so that no case keeps this mark.
test.failing.each<[string, string, Kind]>([
  ["config/data.json", "JSON", json],
  ["src/a.ts", "code", code],
  ["src/a.zig", "text", text],
])(...holds);
