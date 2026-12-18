// The cases of hooks/hold.ts, run by `claude plugin test`. Each body is a return marked
// TODO(rn@ccpm) until the first task of development fills it from its title; the kit has no skip.
import { test } from "claude-code/testing";

test("Given no point open when a turn begins, when begin and then mayEnd run, then mayEnd says the turn may end", () => {
  // TODO(rn@ccpm): the first task of development fills case 1 of hold from its title.
  return;
});

test("Given a point open when a turn begins and still open when mayEnd runs, with notAnswer not called, when mayEnd runs, then it says the turn may not end and its reason holds the point's id, the command session say with --answers and that id, and the tool mcp__pair__not_answer", () => {
  // TODO(rn@ccpm): the first task of development fills case 2 of hold from its title.
  return;
});

test("Given a point open when a turn begins and closed when mayEnd runs, as the model gave the answer by session say, when mayEnd runs, then it says the turn may end", () => {
  // TODO(rn@ccpm): the first task of development fills case 3 of hold from its title.
  return;
});

test("Given a point open when a turn begins and notAnswer called in the turn, when mayEnd runs with the point still open, then it says the turn may end, and the point stays open", () => {
  // TODO(rn@ccpm): the first task of development fills case 4 of hold from its title.
  return;
});

test("Given a held turn that finish has ended, when the next turn begins with the point closed, then mayEnd says the turn may end, so that a hold never outlasts its turn", () => {
  // TODO(rn@ccpm): the first task of development fills case 5 of hold from its title.
  return;
});

test("Given a held turn and a reload of the mod between begin and mayEnd, when a fresh copy of the module runs mayEnd, then it still holds the turn, as the hold lies in $.state and not in the module", () => {
  // TODO(rn@ccpm): the first task of development fills case 6 of hold from its title.
  return;
});

test("Given the points script failing at openPoint, when begin runs and then mayEnd runs, then raiseTrouble is called once with the script's stderr and mayEnd says the turn may end, so that no failure holds a turn that the model can't free", () => {
  // TODO(rn@ccpm): the first task of development fills case 7 of hold from its title.
  return;
});
