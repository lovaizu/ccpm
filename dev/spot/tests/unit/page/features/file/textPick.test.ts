import "../../browser";
import { afterEach, expect, test } from "bun:test";
import { createComponent, render } from "@solidjs/web";
import { flush } from "solid-js";
import Pickable from "../../../../../src/elements/Pickable";
import {
  type Frame,
  framesIn,
  linesSelected,
  selectedOf,
} from "../../../../../src/features/file/textPick";

// The Pickables that a case mounted, each taken off once it ends.
const shown: Array<() => void> = [];

afterEach(() => {
  for (const dispose of shown.splice(0)) dispose();
  document.body.innerHTML = "";
  getSelection()?.removeAllRanges();
});

// A view of the lines `texts`, from line 1, each a frame of its own, below a header that is none.
function linesOf(texts: string[]): { header: Element; frames: Frame[] } {
  document.body.innerHTML = `<header>docs/a.md</header>${texts
    .map((text) => `<div><button>${text.length}</button><div>${text}</div></div>`)
    .join("")}`;
  const header = document.querySelector("header") as Element;
  const elements = [...document.querySelectorAll("div > div")];
  return {
    header,
    frames: elements.map((element, index) => ({
      element,
      lines: { start: index + 1, end: index + 1 },
    })),
  };
}

function textOf(frame: Frame | Element | undefined): Node {
  const element = frame instanceof Element ? frame : frame?.element;
  return element?.firstChild as Node;
}

function rangeOf(start: Node, startOffset: number, end: Node, endOffset: number): Range {
  const range = document.createRange();
  range.setStart(start, startOffset);
  range.setEnd(end, endOffset);
  return range;
}

// The lines that a selection names from the third character of the first of `texts`, each a line,
// to the third of the last, dragged down.
function selectedAcross(texts: string[]) {
  const { frames } = linesOf(texts);
  const range = rangeOf(textOf(frames[0]), 2, textOf(frames.at(-1)), 3);
  return linesSelected({ range, backward: false }, frames);
}

test("Given a few words selected within a line, when the lines selected are read, then they name that line with the words", () => {
  const { frames } = linesOf(["alpha", "beta gamma delta"]);
  const range = rangeOf(textOf(frames[1]), 5, textOf(frames[1]), 10);
  expect(linesSelected({ range, backward: false }, frames)).toEqual({
    start: 2,
    end: 2,
    text: "gamma",
  });
});

test("Given a selection from the middle of line 1 into line 3, when the lines selected are read, then they name lines 1-3 with the text of each, a line apart, and none of their numbers", () => {
  expect(selectedAcross(["alpha", "beta", "gamma"])).toEqual({
    start: 1,
    end: 3,
    text: "pha\nbeta\ngam",
  });
});

test("Given a selection from line 1 over a blank line 2 into line 3, when the lines selected are read, then they name lines 1-3 with the blank line kept in the text", () => {
  expect(selectedAcross(["alpha", "", "gamma"])).toEqual({
    start: 1,
    end: 3,
    text: "pha\n\ngam",
  });
});

test("Given a selection over an empty line that holds a line break, as the diff draws one, when the lines selected are read, then the text keeps one blank line for it", () => {
  expect(selectedAcross(["alpha", "\n", "gamma"])?.text).toBe("pha\n\ngam");
});

test("Given a line selected whole up to the start of the next, as a triple click selects it, when the lines selected are read, then they name that line alone", () => {
  const { frames } = linesOf(["alpha", "beta"]);
  const range = rangeOf(textOf(frames[0]), 0, textOf(frames[1]), 0);
  expect(linesSelected({ range, backward: false }, frames)).toEqual({
    start: 1,
    end: 1,
    text: "alpha",
  });
});

test("Given a few words selected within a block of lines 5-9, when the lines selected are read, then they name lines 5-9", () => {
  document.body.innerHTML = "<p>A paragraph that runs over five lines.</p>";
  const element = document.querySelector("p") as Element;
  const range = rangeOf(textOf(element), 2, textOf(element), 11);
  expect(
    linesSelected({ range, backward: false }, [{ element, lines: { start: 5, end: 9 } }]),
  ).toEqual({ start: 5, end: 9, text: "paragraph" });
});

test("Given a few words selected in a cell of a table, when the lines selected are read, then they name the cell's line, not the table's", () => {
  document.body.innerHTML = "<table><tr><td>Role</td><td>Owner</td></tr></table>";
  const table = document.querySelector("table") as Element;
  const [role, owner] = [...document.querySelectorAll("td")];
  const range = rangeOf(textOf(owner), 0, textOf(owner), 3);
  expect(
    linesSelected({ range, backward: false }, [
      { element: table, lines: { start: 3, end: 5 } },
      { element: role as Element, lines: { start: 5, end: 5 } },
      { element: owner as Element, lines: { start: 5, end: 5 } },
    ]),
  ).toEqual({ start: 5, end: 5, text: "Own" });
});

test("Given a selection from the file's header into line 2, when the lines selected are read, then they name lines 1-2 with their text alone", () => {
  const { header, frames } = linesOf(["alpha", "beta"]);
  const range = rangeOf(textOf(header), 5, textOf(frames[1]), 2);
  expect(linesSelected({ range, backward: false }, frames)).toEqual({
    start: 1,
    end: 2,
    text: "alpha\nbe",
  });
});

test("Given a selection in the file's header alone, when the lines selected are read, then they name nothing", () => {
  const { header, frames } = linesOf(["alpha"]);
  const range = rangeOf(textOf(header), 0, textOf(header), 4);
  expect(linesSelected({ range, backward: false }, frames)).toBeUndefined();
});

test("Given white space alone selected in a line, when the lines selected are read, then they name nothing", () => {
  const { frames } = linesOf(["alpha   beta"]);
  const range = rangeOf(textOf(frames[0]), 5, textOf(frames[0]), 8);
  expect(linesSelected({ range, backward: false }, frames)).toBeUndefined();
});

test("Given a view that shows no lines, when the lines selected are read, then they name nothing", () => {
  const { header } = linesOf([]);
  const range = rangeOf(textOf(header), 0, textOf(header), 4);
  expect(linesSelected({ range, backward: false }, [])).toBeUndefined();
});

// The diff's removed line 10 and its added lines 10-11, in that order.
function sidesOf(): Frame[] {
  const { frames } = linesOf(["old ten", "new ten", "new eleven"]);
  const sides = [
    { start: 10, end: 10, side: "old" as const },
    { start: 10, end: 10, side: "new" as const },
    { start: 11, end: 11, side: "new" as const },
  ];
  return frames.map((frame, index) => ({ ...frame, lines: sides[index] ?? frame.lines }));
}

test("Given a selection dragged down from a removed line over added lines, when the lines selected are read, then they name the removed line on the old side, with the text of all", () => {
  const frames = sidesOf();
  const range = rangeOf(textOf(frames[0]), 4, textOf(frames[2]), 3);
  expect(linesSelected({ range, backward: false }, frames)).toEqual({
    start: 10,
    end: 10,
    side: "old",
    text: "ten\nnew ten\nnew",
  });
});

test("Given the same selection dragged up from the added lines, when the lines selected are read, then they name the added lines on the new side, with the text of all", () => {
  const frames = sidesOf();
  const range = rangeOf(textOf(frames[0]), 4, textOf(frames[2]), 3);
  expect(linesSelected({ range, backward: true }, frames)).toEqual({
    start: 10,
    end: 11,
    side: "new",
    text: "ten\nnew ten\nnew",
  });
});

test("Given a selection dragged down, when the page reads the browser's selection, then it gives its range, not backward", () => {
  const { frames } = linesOf(["alpha", "beta"]);
  const selection = getSelection() as Selection;
  selection.setBaseAndExtent(textOf(frames[0]), 1, textOf(frames[1]), 2);
  const selected = selectedOf(selection);
  expect([selected?.range.startOffset, selected?.range.endOffset, selected?.backward]).toEqual([
    1,
    2,
    false,
  ]);
});

test("Given a selection dragged up, when the page reads the browser's selection, then it gives its range, backward", () => {
  const { frames } = linesOf(["alpha", "beta"]);
  const selection = getSelection() as Selection;
  selection.setBaseAndExtent(textOf(frames[1]), 2, textOf(frames[0]), 1);
  const selected = selectedOf(selection);
  expect([selected?.range.startOffset, selected?.range.endOffset, selected?.backward]).toEqual([
    1,
    2,
    true,
  ]);
});

test("Given no selection, when the page reads the browser's selection, then it gives none", () => {
  expect(selectedOf(getSelection() as Selection)).toBeUndefined();
});

// Mounts a Pickable of each of `blocks`, those of the old side within a removed run, as DiffMarkdown
// shows them.
function pickables(blocks: Array<{ start: number; end: number; old: boolean }>): HTMLElement {
  const root = document.createElement("div");
  document.body.append(root);
  for (const lines of blocks) {
    const holder = document.createElement(lines.old ? "del" : "div");
    if (lines.old) holder.dataset.side = "old";
    root.append(holder);
    shown.push(
      render(
        () =>
          createComponent(Pickable, {
            lines,
            selected: false,
            kind: "block",
            onPick: () => {},
            children: `lines ${lines.start}-${lines.end}`,
          }),
        holder,
      ),
    );
  }
  flush();
  return root;
}

test("Given a file's view of elements, when its frames are read, then each gives its lines on no side, in their order", () => {
  const root = pickables([
    { start: 1, end: 2, old: false },
    { start: 4, end: 4, old: false },
  ]);
  expect(framesIn(root, false).map((frame) => [frame.element.textContent, frame.lines])).toEqual([
    ["lines 1-2", { start: 1, end: 2 }],
    ["lines 4-4", { start: 4, end: 4 }],
  ]);
});

test("Given the rendered diff, when its frames are read, then an element in a removed run is on the old side and any other on the new", () => {
  const root = pickables([
    { start: 3, end: 3, old: true },
    { start: 3, end: 5, old: false },
  ]);
  expect(framesIn(root, true).map((frame) => frame.lines)).toEqual([
    { start: 3, end: 3, side: "old" },
    { start: 3, end: 5, side: "new" },
  ]);
});
