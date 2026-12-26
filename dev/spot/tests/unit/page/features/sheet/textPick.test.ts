import "../../browser";
import { afterEach, expect, test } from "bun:test";
import { createComponent, render } from "@solidjs/web";
import { flush } from "solid-js";
import * as v from "valibot";
import { LanguageContext } from "../../../../../src/i18n/words";
import Pickable from "../../../../../src/elements/Pickable";
import {
  type Frame,
  framesIn,
  linesSelected,
  selectedOf,
} from "../../../../../src/features/sheet/textPick";

const shown: Array<() => void> = [];

afterEach(() => {
  for (const dispose of shown.splice(0)) dispose();
  document.body.innerHTML = "";
  getSelection()?.removeAllRanges();
});

function linesOf(texts: string[]): { header: Element; frames: Frame[] } {
  document.body.innerHTML = `<header>docs/a.md</header>${texts
    .map((text) => `<div><button>${text.length}</button><div>${text}</div></div>`)
    .join("")}`;
  const header = v.parse(v.instance(Element), document.querySelector("header"));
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
  return v.parse(v.instance(Node), element?.firstChild);
}

function rangeOf(start: Node, startOffset: number, end: Node, endOffset: number): Range {
  const range = document.createRange();
  range.setStart(start, startOffset);
  range.setEnd(end, endOffset);
  return range;
}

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
  const element = v.parse(v.instance(Element), document.querySelector("p"));
  const range = rangeOf(textOf(element), 2, textOf(element), 11);
  expect(
    linesSelected({ range, backward: false }, [{ element, lines: { start: 5, end: 9 } }]),
  ).toEqual({ start: 5, end: 9, text: "paragraph" });
});

test("Given a few words selected in a cell of a table, when the lines selected are read, then they name the cell's line, not the table's", () => {
  document.body.innerHTML = "<table><tr><td>Role</td><td>Owner</td></tr></table>";
  const table = v.parse(v.instance(Element), document.querySelector("table"));
  const [role, owner] = [...document.querySelectorAll("td")];
  const range = rangeOf(textOf(owner), 0, textOf(owner), 3);
  expect(
    linesSelected({ range, backward: false }, [
      { element: table, lines: { start: 3, end: 5 } },
      { element: v.parse(v.instance(Element), role), lines: { start: 5, end: 5 } },
      { element: v.parse(v.instance(Element), owner), lines: { start: 5, end: 5 } },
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

// The parts of a JSON file as their frames hold them: the list of users, each user in it, and a
// pair at the file's top.
function partsOfJson(): Frame[] {
  document.body.innerHTML =
    "<section><div>Ann owner</div><div>Bo guest</div></section><div>name spot</div>";
  const [users, ann, bo, name] = [...document.querySelectorAll("section, div")].map((element) =>
    v.parse(v.instance(Element), element),
  );
  if (users === undefined || ann === undefined || bo === undefined || name === undefined) {
    throw new Error("the case's parts aren't drawn");
  }
  return [
    { element: users, lines: { start: 6, end: 9, jsonPath: "users" } },
    { element: ann, lines: { start: 7, end: 7, jsonPath: "users[0]" } },
    { element: bo, lines: { start: 8, end: 8, jsonPath: "users[1]" } },
    { element: name, lines: { start: 2, end: 2, jsonPath: "name" } },
  ];
}

test("Given a word selected in a part of a JSON file within another, when the lines selected are read, then they name the inner part's lines and its path in the JSON, with the word", () => {
  const frames = partsOfJson();
  const range = rangeOf(textOf(frames[2]), 3, textOf(frames[2]), 8);
  expect(linesSelected({ range, backward: false }, frames)).toEqual({
    start: 8,
    end: 8,
    jsonPath: "users[1]",
    text: "guest",
  });
});

test("Given a selection from one item of a list in a JSON file into the next, when the lines selected are read, then they name both items' lines and the path of the list that holds them", () => {
  const frames = partsOfJson();
  const range = rangeOf(textOf(frames[1]), 4, textOf(frames[2]), 2);
  expect(linesSelected({ range, backward: false }, frames)).toEqual({
    start: 7,
    end: 8,
    jsonPath: "users",
    text: "owner\nBo",
  });
});

test("Given a selection from a part of a JSON file into a part that no part holds with it, when the lines selected are read, then they name the lines of both alone", () => {
  const frames = partsOfJson();
  const range = rangeOf(textOf(frames[2]), 3, textOf(frames[3]), 4);
  expect(linesSelected({ range, backward: false }, frames)).toEqual({
    start: 2,
    end: 8,
    text: "guest\nname",
  });
});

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
  const selection = v.parse(v.instance(Selection), getSelection());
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
  const selection = v.parse(v.instance(Selection), getSelection());
  selection.setBaseAndExtent(textOf(frames[1]), 2, textOf(frames[0]), 1);
  const selected = selectedOf(selection);
  expect([selected?.range.startOffset, selected?.range.endOffset, selected?.backward]).toEqual([
    1,
    2,
    true,
  ]);
});

test("Given no selection, when the page reads the browser's selection, then it gives none", () => {
  expect(selectedOf(v.parse(v.instance(Selection), getSelection()))).toBeUndefined();
});

function pickables(
  blocks: Array<{ start: number; end: number; old: boolean; jsonPath?: string }>,
): HTMLElement {
  const root = document.createElement("div");
  document.body.append(root);
  for (const lines of blocks) {
    const holder = document.createElement(lines.old ? "del" : "div");
    if (lines.old) holder.dataset.side = "old";
    root.append(holder);
    shown.push(
      render(
        () =>
          createComponent(LanguageContext, {
            value: () => "en",
            get children() {
              return createComponent(Pickable, {
                linesFrom1: lines,
                ...(lines.jsonPath !== undefined && { jsonPath: lines.jsonPath }),
                selected: false,
                kind: "block",
                onPick: () => {},
                children: `lines ${lines.start}-${lines.end}`,
              });
            },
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

test("Given a part of a JSON file drawn as an element, when its frame is read, then it gives the part's lines and its path in the JSON", () => {
  const root = pickables([{ start: 3, end: 5, old: false, jsonPath: "server" }]);
  expect(framesIn(root, false).map((frame) => frame.lines)).toEqual([
    { start: 3, end: 5, jsonPath: "server" },
  ]);
});
