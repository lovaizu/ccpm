import "../../../browser";
import { expect, test } from "bun:test";
import { json } from "../../../../../../src/features/kinds/json/kind";

test.failing.each(["config/data.json", "config/DATA.JSON", "tsconfig.json"])(
  "Given a file named %s, when the page asks the JSON kind, then it takes the file",
  (path) => {
    expect(json.takes(path)).toBe(true);
  },
);

test.failing.each(["config/data.jsonc", "config/data.json5", "notes/data.json.txt"])(
  "Given a file named %s, of another extension, when the page asks the JSON kind, then it leaves the file",
  (path) => {
    expect(json.takes(path)).toBe(false);
  },
);
