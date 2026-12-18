// The cases of hooks/look.tsx, run by `claude plugin test`. Each body is empty and fails
// until the first task of development fills it from its title.
import { test } from "claude-code/testing";

test("Given a band of two lines on the terminal and on the desktop, when drawBand draws it, then it gives a RenderElement holding one Text for each line", () => {
  throw new Error("empty case 1 of look: the first task of development fills it");
});

test("Given no line, when drawBand draws it, then it gives undefined, so that the engine draws no empty row", () => {
  throw new Error("empty case 2 of look: the first task of development fills it");
});

test("Given a point with a text and two said texts on the terminal and on the desktop, when drawPoint draws it, then it gives a RenderElement holding the text, and each said text dim under a heading, with no Button", () => {
  throw new Error("empty case 3 of look: the first task of development fills it");
});

test("Given a point whose text has forty lines, when drawPoint draws it, then it holds all forty lines", () => {
  throw new Error("empty case 4 of look: the first task of development fills it");
});
