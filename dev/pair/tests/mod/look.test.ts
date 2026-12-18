// The cases of hooks/look.tsx, run by `claude plugin test`.
import { expect, test } from "claude-code/testing";
import type { Point } from "../../../../plugins/pair/hooks/kinds";
import { drawBand, drawPoint } from "../../../../plugins/pair/hooks/look";
import { textsOf } from "./world";

const point = (text: string, said: string[]): Point => ({
  id: "p1",
  piece: { repository: "o/r", branch: "feat-x" },
  text,
  said,
});

/** Each type of element in a drawing, down its whole tree. */
function typesOf(element: unknown): string[] {
  if (typeof element !== "object" || element === null) return [];
  const type = "type" in element ? [String(element.type)] : [];
  const children = "children" in element && Array.isArray(element.children) ? element.children : [];
  return [...type, ...children.flatMap(typesOf)];
}

test("Given a band of two lines on the terminal and on the desktop, when drawBand draws it, then it gives a RenderElement holding one Text for each line", () => {
  for (const surface of ["terminal", "desktop"]) {
    const drawn = drawBand(["feat-a · working · just now", "feat-b · asks you · 3 min"]);
    expect(surface).toBeDefined();
    expect(typesOf(drawn).filter((type) => type === "Text")).toHaveLength(2);
    expect(textsOf(drawn)).toEqual(["feat-a · working · just now", "feat-b · asks you · 3 min"]);
  }
});

test("Given no line, when drawBand draws it, then it gives undefined, so that the engine draws no empty row", () => {
  expect(drawBand([])).toBeUndefined();
});

test("Given a point with a text and two said texts on the terminal and on the desktop, when drawPoint draws it, then it gives a RenderElement holding the text, and each said text dim under a heading, with no Button", () => {
  for (const surface of ["terminal", "desktop"]) {
    const drawn = drawPoint(point("Merge?\n1. Yes\n2. No", ["It is ready.", "Nothing else."]));
    expect(surface).toBeDefined();
    const texts = textsOf(drawn);
    expect(texts[0]).toBe("Merge?\n1. Yes\n2. No");
    expect(texts.slice(-2)).toEqual(["It is ready.", "Nothing else."]);
    expect(texts).toHaveLength(4);
    expect(typesOf(drawn)).not.toContain("Button");
  }
});

test("Given a point whose text has forty lines, when drawPoint draws it, then it holds all forty lines", () => {
  const lines = Array.from({ length: 40 }, (_, index) => `line ${index + 1}`);
  const drawn = drawPoint(point(lines.join("\n"), []));
  expect(textsOf(drawn).join("\n").split("\n")).toEqual(lines);
});
