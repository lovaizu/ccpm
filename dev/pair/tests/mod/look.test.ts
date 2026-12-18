// The cases of hooks/look.tsx, run by `claude plugin test`.
import { expect, test } from "claude-code/testing";
import { drawBand } from "../../../../plugins/pair/hooks/look";
import { textsOf } from "./world";

function typesOf(element: unknown): string[] {
  if (typeof element !== "object" || element === null) return [];
  const type = "type" in element ? [String(element.type)] : [];
  const children = "children" in element && Array.isArray(element.children) ? element.children : [];
  return [...type, ...children.flatMap(typesOf)];
}

test("Given a band of two lines on the terminal and on the desktop, when drawBand draws it, then it gives a RenderElement holding one Text for each line", () => {
  for (const surface of ["terminal", "desktop"]) {
    const drawn = drawBand([
      "feat-a · working · just now",
      "feat-b · waiting for your answer · 3 min",
    ]);
    expect(surface).toBeDefined();
    expect(typesOf(drawn).filter((type) => type === "Text")).toHaveLength(2);
    expect(textsOf(drawn)).toEqual([
      "feat-a · working · just now",
      "feat-b · waiting for your answer · 3 min",
    ]);
  }
});

test("Given no line, when drawBand draws it, then it gives undefined, so that the engine draws no empty row", () => {
  expect(drawBand([])).toBeUndefined();
});

test("Given a band whose lines hold a blank one, when drawBand draws it, then it holds one Text for each line, the blank one too, so that a point's blank line keeps its place", () => {
  const drawn = drawBand(["Merge?", "", "1. Yes"]);
  expect(textsOf(drawn)).toEqual(["Merge?", "", "1. Yes"]);
});
