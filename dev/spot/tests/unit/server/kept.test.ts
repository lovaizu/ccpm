import { beforeEach, expect, test } from "bun:test";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readKept, Unreadable, writeKept } from "../../../../../plugins/spot/server/kept";
import { WrongMessage } from "../../../../../plugins/spot/contract/message";
import { newFolder } from "../folders";
import { thrown } from "../thrown";

let folder: string;
beforeEach(() => {
  folder = newFolder();
});

test("Given no file at the path, when readKept reads it, then it gives undefined", () => {
  expect(readKept(join(folder, "none.json"), (value) => value)).toBeUndefined();
});

test("Given a file of JSON, when readKept reads it, then it gives what the reader makes of the JSON", () => {
  const file = join(folder, "kept.json");
  writeFileSync(file, '{"a":[1,2]}');
  expect(readKept(file, (value) => ({ read: value }))).toEqual({ read: { a: [1, 2] } });
});

test("Given a file that isn't JSON, when readKept reads it, then it refuses as Unreadable, naming the file and the fix", () => {
  const file = join(folder, "kept.json");
  writeFileSync(file, "{");
  expect(thrown(() => readKept(file, (value) => value))).toEqual({
    type: Unreadable,
    message: `${file} can't be read: it must be JSON. Fix the file or remove it, then run /spot:up again`,
  });
});

test("Given a reader that refuses the JSON, when readKept reads the file, then it refuses as Unreadable with the reader's words", () => {
  const file = join(folder, "kept.json");
  writeFileSync(file, "1");
  const refuse = () => {
    throw new WrongMessage("it must be an object");
  };
  expect(thrown(() => readKept(file, refuse))).toEqual({
    type: Unreadable,
    message: `${file} can't be read: it must be an object. Fix the file or remove it, then run /spot:up again`,
  });
});

test("Given a reader that fails for another reason, when readKept reads the file, then that error passes as it is", () => {
  const file = join(folder, "kept.json");
  writeFileSync(file, "1");
  const fail = () => {
    throw new RangeError("bug");
  };
  expect(thrown(() => readKept(file, fail))).toEqual({ type: RangeError, message: "bug" });
});

test("Given a path that is a folder, when readKept reads it, then the error of the read passes as it is", () => {
  const path = join(folder, "folder.json");
  mkdirSync(path);
  expect(thrown(() => readKept(path, (value) => value))).toEqual({
    type: Error,
    message: "EISDIR: illegal operation on a directory, read",
  });
});

test("Given a file that holds JSON already, when writeKept writes a value, then the file holds the value as indented JSON and no .new file stays", () => {
  const file = join(folder, "kept.json");
  writeFileSync(file, '{"old":true}');
  writeKept(file, { b: 1 });
  expect([readFileSync(file, "utf8"), existsSync(`${file}.new`)]).toEqual([
    '{\n  "b": 1\n}\n',
    false,
  ]);
});
