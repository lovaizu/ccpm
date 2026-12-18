// The cases of hooks/kinds.ts, run by `claude plugin test`.
import { expect, test } from "claude-code/testing";
import { agentTurnOf, noticeOf, pieceLinesOf, pointOf } from "../../../../plugins/pair/hooks/kinds";
import { GLANCE_LINE } from "./world";

test("Given a JSON line of a notice with an id and other fields, when noticeOf reads it, then it gives { isRead: true, value: { id, line } }, line being the line as given and no other field of the notice read", () => {
  const line = '{"id":"7","kind":"turn","trouble":true}';
  expect(noticeOf(line)).toEqual({ isRead: true, value: { id: "7", line } });
});

test("Given a JSON line with no id, when noticeOf reads it, then it gives { isRead: false, line } with the line as given", () => {
  const line = '{"kind":"turn"}';
  expect(noticeOf(line)).toEqual({ isRead: false, line });
});

test("Given a line that is not JSON, when noticeOf reads it, then it gives { isRead: false, line } with the line as given", () => {
  expect(noticeOf("not json")).toEqual({ isRead: false, line: "not json" });
});

test("Given a JSON line of a point with its piece, its text, and three said texts, when pointOf reads it, then it gives { isRead: true, value } holding the id, the piece's repository and branch, the text, and the three said texts in order", () => {
  const said = ["It is ready.", "Tests pass.", "Nothing else is left."];
  const read = pointOf(
    JSON.stringify({
      id: "p1",
      piece: { repository: "o/r", branch: "feat-x" },
      text: "Merge?\n1. Yes\n2. No",
      said,
    }),
  );
  expect(read).toEqual({
    isRead: true,
    value: {
      id: "p1",
      piece: { repository: "o/r", branch: "feat-x" },
      text: "Merge?\n1. Yes\n2. No",
      said,
    },
  });
});

test("Given a JSON line of a point with piece null, when pointOf reads it, then it gives { isRead: true, value } whose piece is null", () => {
  const read = pointOf(JSON.stringify({ id: "p2", piece: null, text: "pair's trouble", said: [] }));
  expect(read).toEqual({
    isRead: true,
    value: { id: "p2", piece: null, text: "pair's trouble", said: [] },
  });
});

test("Given a JSON line of a point with no text, when pointOf reads it, then it gives { isRead: false, line } with the line as given", () => {
  const line = JSON.stringify({ id: "p3", piece: null, said: [] });
  expect(pointOf(line)).toEqual({ isRead: false, line });
});

test("Given three glance lines, each of another stage, when pieceLinesOf reads them, then it gives { isRead: true, value } of three PieceLine in the order given, each with name, stage, minutesInStage, and progress", () => {
  const text = [
    GLANCE_LINE("feat-a", "working", 0),
    GLANCE_LINE("feat-b", "asks-you", 3),
    GLANCE_LINE("feat-c", "stopped", 12),
  ].join("\n");
  expect(pieceLinesOf(text)).toEqual({
    isRead: true,
    value: [
      { name: "feat-a", stage: "working", minutesInStage: 0, progress: null },
      { name: "feat-b", stage: "asks-you", minutesInStage: 3, progress: null },
      { name: "feat-c", stage: "stopped", minutesInStage: 12, progress: null },
    ],
  });
});

test("Given a glance line of a piece that runs on no computer, with no age and a progress, when pieceLinesOf reads it, then it gives a PieceLine with minutesInStage null and that progress", () => {
  const line = GLANCE_LINE("feat-d", "stopped", null, "The export is built.");
  expect(pieceLinesOf(line)).toEqual({
    isRead: true,
    value: [
      { name: "feat-d", stage: "stopped", minutesInStage: null, progress: "The export is built." },
    ],
  });
});

test("Given an empty glance output, when pieceLinesOf reads it, then it gives { isRead: true, value: [] }", () => {
  expect(pieceLinesOf("")).toEqual({ isRead: true, value: [] });
});

test("Given a glance line whose stage word is none of the five, when pieceLinesOf reads it, then it gives { isRead: false, line } naming that line, and no PieceLine of the lines before it", () => {
  const wrong = GLANCE_LINE("feat-b", "sleeping", 3);
  const text = [GLANCE_LINE("feat-a", "working", 0), wrong, GLANCE_LINE("feat-c", "working", 1)];
  expect(pieceLinesOf(text.join("\n"))).toEqual({ isRead: false, line: wrong });
});

test("Given a JSON line of the notice agent's turn that ended once with a text, when agentTurnOf reads it, then it gives { isRead: true, value } holding the state, the end count, and the text", () => {
  const line = JSON.stringify({ state: "ended", ends: 1 });
  expect(agentTurnOf(line)).toEqual({
    isRead: true,
    value: { state: "ended", ends: 1 },
  });
});

test("Given a JSON line of the notice agent's turn whose state is none of the four, when agentTurnOf reads it, then it gives { isRead: false, line } with the line as given", () => {
  const line = JSON.stringify({ state: "asleep", ends: 0 });
  expect(agentTurnOf(line)).toEqual({ isRead: false, line });
});

test("Given a JSON line of the notice agent's turn with a negative count of ends, when agentTurnOf reads it, then it gives { isRead: false, line } with the line as given", () => {
  const line = JSON.stringify({ state: "ended", ends: -1 });
  expect(agentTurnOf(line)).toEqual({ isRead: false, line });
});
