// The cases of hooks/kinds.ts, run by `claude plugin test`. Each body is a return marked
// TODO(rn@ccpm) until the first task of development fills it from its title; the kit has no skip.
import { test } from "claude-code/testing";

test("Given a JSON line of a notice with an id and other fields, when noticeOf reads it, then it gives { isRead: true, value: { id, line } }, line being the line as given and no other field of the notice read", () => {
  // TODO(rn@ccpm): the first task of development fills case 1 of kinds from its title.
  return;
});

test("Given a JSON line with no id, when noticeOf reads it, then it gives { isRead: false, line } with the line as given", () => {
  // TODO(rn@ccpm): the first task of development fills case 2 of kinds from its title.
  return;
});

test("Given a line that is not JSON, when noticeOf reads it, then it gives { isRead: false, line } with the line as given", () => {
  // TODO(rn@ccpm): the first task of development fills case 3 of kinds from its title.
  return;
});

test("Given a JSON line of a point with its piece, its text, and three said texts, when pointOf reads it, then it gives { isRead: true, value } holding the id, the piece's repository and branch, the text, and the three said texts in order", () => {
  // TODO(rn@ccpm): the first task of development fills case 4 of kinds from its title.
  return;
});

test("Given a JSON line of a point with piece null, when pointOf reads it, then it gives { isRead: true, value } whose piece is null", () => {
  // TODO(rn@ccpm): the first task of development fills case 5 of kinds from its title.
  return;
});

test("Given a JSON line of a point with no text, when pointOf reads it, then it gives { isRead: false, line } with the line as given", () => {
  // TODO(rn@ccpm): the first task of development fills case 6 of kinds from its title.
  return;
});

test("Given three glance lines, each of another stage, when pieceLinesOf reads them, then it gives { isRead: true, value } of three PieceLine in the order given, each with name, stage, and minutesInStage", () => {
  // TODO(rn@ccpm): the first task of development fills case 7 of kinds from its title.
  return;
});

test("Given an empty glance output, when pieceLinesOf reads it, then it gives { isRead: true, value: [] }", () => {
  // TODO(rn@ccpm): the first task of development fills case 8 of kinds from its title.
  return;
});

test("Given a glance line whose stage word is none of the five, when pieceLinesOf reads it, then it gives { isRead: false, line } naming that line, and no PieceLine of the lines before it", () => {
  // TODO(rn@ccpm): the first task of development fills case 9 of kinds from its title.
  return;
});
