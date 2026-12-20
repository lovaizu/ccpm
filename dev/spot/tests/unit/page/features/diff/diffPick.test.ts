import "../../browser";
import { expect, test } from "bun:test";
import { diffPicker, framesOfDiff, isInDiff } from "../../../../../src/features/diff/diffPick";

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

test("Given the rows of the unified diff, when their frames are read, then a removed row is on the old side and an added or unchanged one on the new, each by its line", () => {
  const root = document.createElement("div");
  root.innerHTML = [
    '<div data-gutter><div data-line="9">9</div></div>',
    "<div data-content>",
    '<div data-line="9" data-line-type="context">same</div>',
    '<div data-line="10" data-line-type="change-deletion">removed</div>',
    '<div data-line="10" data-line-type="change-addition">added</div>',
    "</div>",
  ].join("");
  expect(framesOfDiff(root).map((frame) => [frame.element.textContent, frame.lines])).toEqual([
    ["same", { start: 9, end: 9, side: "new" }],
    ["removed", { start: 10, end: 10, side: "old" }],
    ["added", { start: 10, end: 10, side: "new" }],
  ]);
});

// The diff's shadow tree, and a thread's reply field beside it in the page, as the page lays them.
function diffAndReply(): { root: ShadowRoot; line: Text; lane: HTMLElement } {
  const host = document.createElement("div");
  const root = host.attachShadow({ mode: "open" });
  const line = document.createTextNode("pipx install tidy");
  root.append(line);
  const field = document.createElement("textarea");
  const lane = document.createElement("div");
  lane.append(field);
  document.body.append(host, lane);
  return { root, line, lane };
}

// happy-dom has no StaticRange, which getComposedRanges() gives, so the range is its four fields
// and whether it's collapsed, as the DOM Standard's "Interface AbstractRange" defines them.
function rangeOf(start: [Node, number], end: [Node, number]): AbstractRange {
  return {
    startContainer: start[0],
    startOffset: start[1],
    endContainer: end[0],
    endOffset: end[1],
    collapsed: false,
  };
}

test("Given text selected on a line of the diff, when the page reads the selection, then it lies in the diff", () => {
  const { root, line } = diffAndReply();
  expect(isInDiff(root, rangeOf([line, 0], [line, 4]))).toBe(true);
});

test("Given the caret in a thread's reply field, which getComposedRanges() gives as a range around the field, when the page reads the selection, then it doesn't lie in the diff", () => {
  const { root, lane } = diffAndReply();
  expect(isInDiff(root, rangeOf([lane, 0], [lane, 1]))).toBe(false);
});

test("Given text selected from the page into a line of the diff, when the page reads the selection, then it lies in the diff", () => {
  const { root, line, lane } = diffAndReply();
  expect(isInDiff(root, rangeOf([lane, 0], [line, 4]))).toBe(true);
});
