// The cases of hooks/kinds.ts, run by `claude plugin test`.
import { expect, test } from "claude-code/testing";
import { agentTurnOf, noticeOf, pointOf } from "../../../../plugins/pair/hooks/kinds";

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
