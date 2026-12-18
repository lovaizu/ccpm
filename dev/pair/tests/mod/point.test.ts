// The cases of hooks/point.ts, run by `claude plugin test`. Each body is a return marked
// TODO(rn@ccpm) until the first task of development fills it from its title; the kit has no skip.
import { test } from "claude-code/testing";

test("Given no waiting point, when poll runs, then nextPoint is asked, session.append is not called, and poll resolves undefined", () => {
  // TODO(rn@ccpm): the first task of development fills case 1 of point from its title.
  return;
});

test('Given a waiting point, when poll runs, then session.append is called first with a system row named "pair.point" holding the point as data and its text, and then with a user row with no name whose text is orchestratorLineOf(point), and poll resolves that Point', () => {
  // TODO(rn@ccpm): the first task of development fills case 2 of point from its title.
  return;
});

test("Given a point shown and the script giving none, when poll runs ten times, then session.append is not called again", () => {
  // TODO(rn@ccpm): the first task of development fills case 3 of point from its title.
  return;
});

test("Given isResume true, when poll runs, and then once more, then the first asks the script with --again and the second without it", () => {
  // TODO(rn@ccpm): the first task of development fills case 4 of point from its title.
  return;
});

test("Given a point whose first row the engine refuses with { deny }, when poll runs, and then once more, then the second asks with --again and shows the point again, and no row of it was stored between", () => {
  // TODO(rn@ccpm): the first task of development fills case 5 of point from its title.
  return;
});

test("Given a point with a piece, a text of 100000 characters, and two said texts, when orchestratorLineOf reads it, then it gives a line that holds the point's id, the piece's repository and branch, the whole text, and each said text in order, none cut", () => {
  // TODO(rn@ccpm): the first task of development fills case 6 of point from its title.
  return;
});

test("Given a point of pair's own trouble with piece null, when orchestratorLineOf reads it, then it gives a line that says the point holds no piece, so that no word is given to a session", () => {
  // TODO(rn@ccpm): the first task of development fills case 7 of point from its title.
  return;
});
