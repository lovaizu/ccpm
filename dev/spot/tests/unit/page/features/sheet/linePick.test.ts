import { expect, test } from "bun:test";
import { linePicker } from "../../../../../src/features/sheet/linePick";

test("Given a pick of a line, when it's picked without Shift, then it selects that line alone", () => {
  expect(linePicker()(7, false, 1)).toEqual({ start: 7, end: 7 });
});

test("Given a line picked before, when a line above is picked with Shift, then the lines between them are selected", () => {
  const pick = linePicker();
  pick(7, false, 1);
  expect(pick(3, true, 1)).toEqual({ start: 3, end: 7 });
});

test("Given a range picked with Shift, when another line is picked with Shift, then it extends from the same line picked first", () => {
  const pick = linePicker();
  pick(7, false, 1);
  pick(3, true, 1);
  expect(pick(9, true, 1)).toEqual({ start: 7, end: 9 });
});

test("Given no line picked before, when a line is picked with Shift, then it selects from the first line given", () => {
  expect(linePicker()(5, true, 2)).toEqual({ start: 2, end: 5 });
});

test("Given two pickers, when one picks a line, then the other keeps no line picked before", () => {
  const one = linePicker();
  const other = linePicker();
  one(7, false, 1);
  expect(other(5, true, 1)).toEqual({ start: 1, end: 5 });
});
