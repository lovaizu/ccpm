import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as v from "../../../../../plugins/spot/packages/valibot.js";
import {
  hasCode,
  jsonOf,
  JsonObject,
  JsonRecord,
  parsed,
  readByServer,
  Text,
  Words,
  WrongMessage,
} from "../../../../../plugins/spot/contract/message";
import { thrown } from "../thrown";

const NAME = 'a pet\'s "name" must be its name';
const TAG = "each tag must be a word";
const PET = JsonObject({ name: Text(NAME), tags: v.optional(v.array(Text(TAG))) }, "a pet");

test("Given a value of the schema's form, when parsed reads it, then it gives the schema's output", () => {
  expect(parsed(PET, { name: "Rex", tags: ["dog"], extra: 1 })).toEqual({
    name: "Rex",
    tags: ["dog"],
  });
});

test("Given a field of the wrong type, when parsed reads it, then it refuses with the field's message and the value that came", () => {
  expect(thrown(() => parsed(PET, { name: 7 }))).toEqual({
    type: WrongMessage,
    message: `${NAME}, not 7`,
  });
});

test("Given a field left out, when parsed reads it, then it refuses with the field's message, saying it was left out", () => {
  expect(thrown(() => parsed(PET, {}))).toEqual({
    type: WrongMessage,
    message: `${NAME}, not left out`,
  });
});

test("Given a value wrong below a field, when parsed reads it, then it refuses, naming where the value lies", () => {
  expect(thrown(() => parsed(PET, { name: "Rex", tags: ["dog", ""] }))).toEqual({
    type: WrongMessage,
    message: `${TAG}, not "" at tags.1`,
  });
});

test("Given a message for the whole value, when parsed reads a field of the wrong type, then it refuses with that message, naming where the value lies", () => {
  expect(thrown(() => parsed(PET, { name: 7 }, "a pet must be { name }"))).toEqual({
    type: WrongMessage,
    message: "a pet must be { name }, not 7 at name",
  });
});

test("Given a value of more than 100 characters, when parsed refuses it, then it shows its first 100 and an ellipsis", () => {
  expect(thrown(() => parsed(PET, { name: ["x".repeat(120)] }))).toEqual({
    type: WrongMessage,
    message: `${NAME}, not ["${"x".repeat(98)}…`,
  });
});

test("Given a number that JSON can't write, when parsed refuses it, then it shows the number", () => {
  expect(thrown(() => parsed(v.pipe(v.number(), v.finite("a finite number")), Infinity))).toEqual({
    type: WrongMessage,
    message: "a finite number, not Infinity",
  });
});

test("Given a value that a check of the whole refuses, when parsed reads it, then it shows the whole value", () => {
  const named = v.pipe(
    PET,
    v.check(({ name }) => name !== "Rex", "a pet isn't named Rex"),
  );
  expect(thrown(() => parsed(named, { name: "Rex" }))).toEqual({
    type: WrongMessage,
    message: 'a pet isn\'t named Rex, not {"name":"Rex"}',
  });
});

test("Given JSON, when jsonOf reads it, then it gives the value", () => {
  expect(jsonOf('{"a":[1]}', "a pet")).toEqual({ a: [1] });
});

test("Given text that isn't JSON, when jsonOf reads it, then it refuses, naming what must be JSON", () => {
  expect(thrown(() => jsonOf("{", "a pet"))).toEqual({
    type: WrongMessage,
    message: "a pet must be JSON",
  });
});

test("Given a list, when a JSON object is read, then it refuses with the object's message", () => {
  expect(thrown(() => parsed(PET, [{ name: "Rex" }]))).toEqual({
    type: WrongMessage,
    message: 'a pet, not [{"name":"Rex"}]',
  });
});

test("Given text, when a JSON object with no message of its own is read under message(), then it refuses with message()'s", () => {
  const unnamed = v.message(JsonObject({ name: Text() }), "a pet must be an object");
  expect(thrown(() => parsed(unnamed, "Rex"))).toEqual({
    type: WrongMessage,
    message: 'a pet must be an object, not "Rex"',
  });
});

test("Given a JSON object of any values, when a JSON record is read, then it gives the object", () => {
  expect(parsed(JsonRecord("a record"), { a: 1, b: [null] })).toEqual({ a: 1, b: [null] });
});

test("Given a list, when a JSON record is read, then it refuses with the record's message", () => {
  expect(thrown(() => parsed(JsonRecord("a record"), [1]))).toEqual({
    type: WrongMessage,
    message: "a record, not [1]",
  });
});

test("Given words with spaces at their ends, when they are read, then they come without them", () => {
  expect(parsed(Words("words"), "  Why?\n")).toBe("Why?");
});

test("Given spaces alone, when words are read, then it refuses, showing the spaces as they came", () => {
  expect(thrown(() => parsed(Words("words"), " \n"))).toEqual({
    type: WrongMessage,
    message: 'words, not " \\n"',
  });
});

test("Given an error with the code asked, when hasCode reads it, then it has it", () => {
  expect(hasCode(Object.assign(new Error("gone"), { code: "ENOENT" }), "ENOENT")).toBe(true);
});

test("Given an error with another code, when hasCode reads it, then it hasn't", () => {
  expect(hasCode(Object.assign(new Error("busy"), { code: "EADDRINUSE" }), "ENOENT")).toBe(false);
});

test("Given text thrown, when hasCode reads it, then it has no code", () => {
  expect(hasCode("ENOENT", "ENOENT")).toBe(false);
});

test("Given a value that the contract's check takes, when readByServer reads it by that check, then it gives what the check gives", () => {
  expect(
    readByServer(
      (value) => parsed(PET, value),
      { name: "Rex" },
      (why) => `unread: ${why}`,
    ),
  ).toEqual({
    name: "Rex",
  });
});

test("Given a value that the contract's check refuses, when readByServer reads it by that check, then it fails with the page's words around the check's", () => {
  expect(
    thrown(() =>
      readByServer(
        (value) => parsed(PET, value),
        { name: 7 },
        (why) => `unread: ${why}`,
      ),
    ),
  ).toEqual({
    type: Error,
    message: `unread: ${NAME}, not 7`,
  });
});

test("Given each module of the contract, which the page, the server, and the mod import, when its imports are read, then each is of the contract or of the plugin's packages, as not all three have any other", () => {
  const contract = join(import.meta.dir, "../../../../../plugins/spot/contract");
  const imported = [...new Bun.Glob("*.ts").scanSync(contract)].flatMap((file) =>
    new Bun.Transpiler({ loader: "ts" }).scanImports(readFileSync(join(contract, file), "utf-8")),
  );
  expect(imported.map(({ path }) => path).filter((path) => !/^\.\.?\//.test(path))).toEqual([]);
});
