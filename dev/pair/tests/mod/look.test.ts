// The cases of hooks/look.ts, run by `claude plugin test`.
import { expect, test } from "claude-code/testing";
import { drawPoint } from "../../../../plugins/pair/hooks/look";
import { textsOf } from "./world";

test("Given a point's text with a blank line, when drawPoint draws it, then it holds one Text for each line, the blank one too, so that a point's blank line keeps its place", () => {
  expect(textsOf(drawPoint("Merge?\n\n1. Yes"))).toEqual(["Merge?", "", "1. Yes"]);
});
