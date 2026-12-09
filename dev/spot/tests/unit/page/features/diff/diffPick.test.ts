import { expect, test } from "bun:test";
import { diffPicker } from "../../../../../src/features/diff/diffPick";

test("Given a removed line, when it's picked without Shift, then it selects that line alone on the old side", () => {
  expect(diffPicker()(8, "change-deletion", false)).toEqual({ start: 8, end: 8, side: "old" });
});

test("Given an added line, when it's picked, then it selects that line on the new side", () => {
  expect(diffPicker()(8, "change-addition", false)).toEqual({ start: 8, end: 8, side: "new" });
});

test("Given an unchanged line, when it's picked, then it selects that line on the new side", () => {
  expect(diffPicker()(9, "context", false)).toEqual({ start: 9, end: 9, side: "new" });
});

test("Given an added line picked before, when an unchanged line below is picked with Shift, then the lines between them on the new side are selected", () => {
  const pick = diffPicker();
  pick(8, "change-addition", false);
  expect(pick(10, "context", true)).toEqual({ start: 8, end: 10, side: "new" });
});

test("Given a removed line picked before, when another removed line is picked with Shift, then the lines between them on the old side are selected", () => {
  const pick = diffPicker();
  pick(12, "change-deletion", false);
  expect(pick(10, "change-deletion", true)).toEqual({ start: 10, end: 12, side: "old" });
});

test("Given an added line picked before, when a removed line is picked with Shift, then a new selection starts at that line on the old side", () => {
  const pick = diffPicker();
  pick(8, "change-addition", false);
  expect(pick(8, "change-deletion", true)).toEqual({ start: 8, end: 8, side: "old" });
});

test("Given a selection started anew on the old side, when another removed line is picked with Shift, then it extends from the line that started it", () => {
  const pick = diffPicker();
  pick(3, "change-addition", false);
  pick(8, "change-deletion", true);
  expect(pick(10, "change-deletion", true)).toEqual({ start: 8, end: 10, side: "old" });
});

test("Given no line picked before, when a line is picked with Shift, then it selects that line alone", () => {
  expect(diffPicker()(5, "context", true)).toEqual({ start: 5, end: 5, side: "new" });
});
