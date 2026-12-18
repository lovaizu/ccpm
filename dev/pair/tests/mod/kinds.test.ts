// The cases of hooks/kinds.ts, run by `claude plugin test`. Each body is empty and fails
// until the first task of development fills it from its title.
import { test } from "claude-code/testing";

test("Given a JSON line of a notice with an id and other fields, when noticeOf reads it, then it gives { isRead: true, value: { id, line } }, line being the line as given and no other field of the notice read", () => {
  throw new Error("empty case 1 of kinds: the first task of development fills it");
});

test("Given a JSON line with no id, when noticeOf reads it, then it gives { isRead: false, line } with the line as given", () => {
  throw new Error("empty case 2 of kinds: the first task of development fills it");
});

test("Given a line that is not JSON, when noticeOf reads it, then it gives { isRead: false, line } with the line as given", () => {
  throw new Error("empty case 3 of kinds: the first task of development fills it");
});

test("Given a JSON line of a point with its piece, its text, and three said texts, when pointOf reads it, then it gives { isRead: true, value } holding the id, the piece's repository and branch, the text, and the three said texts in order", () => {
  throw new Error("empty case 4 of kinds: the first task of development fills it");
});

test("Given a JSON line of a point with piece null, when pointOf reads it, then it gives { isRead: true, value } whose piece is null", () => {
  throw new Error("empty case 5 of kinds: the first task of development fills it");
});

test("Given a JSON line of a point with no text, when pointOf reads it, then it gives { isRead: false, line } with the line as given", () => {
  throw new Error("empty case 6 of kinds: the first task of development fills it");
});

test("Given three glance lines, each of another stage, when pieceLinesOf reads them, then it gives { isRead: true, value } of three PieceLine in the order given, each with name, stage, and minutesInStage", () => {
  throw new Error("empty case 7 of kinds: the first task of development fills it");
});

test("Given an empty glance output, when pieceLinesOf reads it, then it gives { isRead: true, value: [] }", () => {
  throw new Error("empty case 8 of kinds: the first task of development fills it");
});

test("Given a glance line whose stage word is none of the five, when pieceLinesOf reads it, then it gives { isRead: false, line } naming that line, and no PieceLine of the lines before it", () => {
  throw new Error("empty case 9 of kinds: the first task of development fills it");
});
