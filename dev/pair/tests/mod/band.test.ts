// The cases of hooks/band.ts, run by `claude plugin test`. Each body is empty and fails
// until the first task of development fills it from its title.
import { test } from "claude-code/testing";

test("Given no piece, when linesOf reads none, then it gives []", () => {
  throw new Error("empty case 1 of band: the first task of development fills it");
});

test('Given one piece "feat-x" working for 0 minutes, and then for 3, when linesOf reads it, then it gives ["feat-x · working · just now"] and ["feat-x · working · 3 min"]', () => {
  throw new Error("empty case 2 of band: the first task of development fills it");
});

test('Given one piece in each of the five stages, when linesOf reads them, then the words are "working", "pair is on it", "asks you", "starting anew", and "stopped"', () => {
  throw new Error("empty case 3 of band: the first task of development fills it");
});

test('Given five pieces, when linesOf reads them, then it gives five lines and no "+N more"', () => {
  throw new Error("empty case 4 of band: the first task of development fills it");
});

test('Given six pieces, and twelve pieces, when linesOf reads each, then it gives five lines and "+1 more", and five lines and "+7 more"', () => {
  throw new Error("empty case 5 of band: the first task of development fills it");
});

test("Given pieces of which one asks, one has been 20 minutes in its stage, one 5, and two 5 in the order given, when linesOf reads them, then the asking one comes first, then the longest in its stage, and the ties in the order given", () => {
  throw new Error("empty case 6 of band: the first task of development fills it");
});

test("Given more than five pieces in which the newest asks nothing, when linesOf reads them, then the lines left out are the newest in their stage", () => {
  throw new Error("empty case 7 of band: the first task of development fills it");
});
