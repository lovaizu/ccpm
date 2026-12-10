import { expect, test } from "bun:test";
import { fieldsOf } from "../../../../../src/features/feedback/permissions";

test("Given an Edit's input, when fieldsOf reads it, then it gives each field in its order, text as it stands and any other value as JSON", () => {
  expect(
    fieldsOf({
      file_path: "/work/demo/README.md",
      old_string: "The answer is 41.",
      new_string: "The answer is 42.",
      replace_all: false,
    }),
  ).toEqual([
    { name: "file_path", text: "/work/demo/README.md" },
    { name: "old_string", text: "The answer is 41." },
    { name: "new_string", text: "The answer is 42." },
    { name: "replace_all", text: "false" },
  ]);
});

test("Given an input whose field holds an object, when fieldsOf reads it, then it gives the object as indented JSON", () => {
  expect(fieldsOf({ edits: [{ old_string: "a" }] })).toEqual([
    { name: "edits", text: '[\n  {\n    "old_string": "a"\n  }\n]' },
  ]);
});

test("Given an input of no field, when fieldsOf reads it, then it gives none", () => {
  expect(fieldsOf({})).toEqual([]);
});

test("Given a Bash command of several lines, when fieldsOf reads it, then it keeps the lines as they stand", () => {
  expect(fieldsOf({ command: "git add .\ngit commit" })).toEqual([
    { name: "command", text: "git add .\ngit commit" },
  ]);
});
