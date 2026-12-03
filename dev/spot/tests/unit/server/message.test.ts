import { expect, test } from "bun:test";
import { isObject, isText } from "../../../../../plugins/spot/server/message";

test("Given a JSON object, when isObject reads it, then it is an object", () => {
  expect(isObject({ a: 1 })).toBe(true);
});

test("Given a list, when isObject reads it, then it is no object", () => {
  expect(isObject([1])).toBe(false);
});

test("Given null, when isObject reads it, then it is no object", () => {
  expect(isObject(null)).toBe(false);
});

test("Given a number, when isObject reads it, then it is no object", () => {
  expect(isObject(1)).toBe(false);
});

test("Given text that isn't empty, when isText reads it, then it is text", () => {
  expect(isText("a")).toBe(true);
});

test("Given empty text, when isText reads it, then it is no text", () => {
  expect(isText("")).toBe(false);
});

test("Given a number, when isText reads it, then it is no text", () => {
  expect(isText(1)).toBe(false);
});
