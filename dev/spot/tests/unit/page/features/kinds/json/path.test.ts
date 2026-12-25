import { expect, test } from "bun:test";
import {
  differOnlyInItemNumbers,
  pathOf,
  type Step,
} from "../../../../../../src/features/kinds/json/path";

test.each<[string, [Step, ...Step[]], string]>([
  ["a key that is a name of JavaScript", ["values"], "values"],
  ["names, one under another", ["server", "port"], "server.port"],
  ["names that begin with $ and _", ["$schema", "_id"], "$schema._id"],
  ["an index under a key", ["values", 2], "values[2]"],
  ["an index of the file's array, then a key", [0, "name"], "[0].name"],
  ["a key with a space", ["a b"], '["a b"]'],
  ["a key that begins with a digit, under a key", ["sizes", "1st"], 'sizes["1st"]'],
  ["a key with a quote", ['say "hi"'], '["say \\"hi\\""]'],
  ["an empty key", [""], '[""]'],
])(
  "Given %s, when the path is written, then it names the value as JavaScript reaches it",
  (_given, steps, written) => {
    expect(pathOf(steps)).toBe(written);
  },
);

test.each<[string, string, string, boolean]>([
  ["the numbers of their items", "values[1].tags[2]", "values[12].tags[0]", true],
  ["a key", "values[1].t", "values[2].n", false],
  ["a number within a quoted key", '["a\\"[1]"]', '["a\\"[2]"]', false],
])(
  "Given two paths that differ in %s, when they are compared, then only item numbers count as no other difference",
  (_given, one, other, only) => {
    expect(differOnlyInItemNumbers(one, other)).toBe(only);
  },
);
