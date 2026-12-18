// The cases of hooks/band.ts, run by `claude plugin test`. Each body is a return marked
// TODO(rn@ccpm) until the first task of development fills it from its title; the kit has no skip.
import { test } from "claude-code/testing";

test("Given no piece, when linesOf reads none, then it gives []", () => {
  // TODO(rn@ccpm): the first task of development fills case 1 of band from its title.
  return;
});

test('Given one piece "feat-x" working for 0 minutes, and then for 3, when linesOf reads it, then it gives ["feat-x · working · just now"] and ["feat-x · working · 3 min"]', () => {
  // TODO(rn@ccpm): the first task of development fills case 2 of band from its title.
  return;
});

test('Given one piece in each of the five stages, when linesOf reads them, then the words are "working", "pair is on it", "asks you", "starting anew", and "stopped"', () => {
  // TODO(rn@ccpm): the first task of development fills case 3 of band from its title.
  return;
});

test('Given five pieces, when linesOf reads them, then it gives five lines and no "+N more"', () => {
  // TODO(rn@ccpm): the first task of development fills case 4 of band from its title.
  return;
});

test('Given six pieces, and twelve pieces, when linesOf reads each, then it gives five lines and "+1 more", and five lines and "+7 more"', () => {
  // TODO(rn@ccpm): the first task of development fills case 5 of band from its title.
  return;
});

test("Given pieces of which one asks, one has been 20 minutes in its stage, one 5, and two 5 in the order given, when linesOf reads them, then the asking one comes first, then the longest in its stage, and the ties in the order given", () => {
  // TODO(rn@ccpm): the first task of development fills case 6 of band from its title.
  return;
});

test("Given more than five pieces in which the newest asks nothing, when linesOf reads them, then the lines left out are the newest in their stage", () => {
  // TODO(rn@ccpm): the first task of development fills case 7 of band from its title.
  return;
});

test("Given an open point whose text starts with a question and goes on with options, and two pieces, when linesOf reads them, then the first line holds the question's first line and says the point waits on the user, and no other line of the text, and the pieces' lines follow", () => {
  // TODO(rn@ccpm): the first task of development fills case 8 of band from its title.
  return;
});

test("Given an open point and six pieces, and then no open point and six pieces, when linesOf reads each, then the first gives seven lines, the point's, five pieces', and \"+1 more\", and the second gives six, with no line for a point", () => {
  // TODO(rn@ccpm): the first task of development fills case 9 of band from its title.
  return;
});
