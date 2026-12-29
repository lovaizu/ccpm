import "../../browser";
import { expect, test } from "bun:test";
import { createRoot, flush } from "solid-js";
import type { LineRange } from "../../../../../../../plugins/spot/contract/thread";
import { FILE_HEADER } from "../../../../../src/features/sheet/kind";
import { type DrawnFile, useReadingPlace } from "../../../../../src/features/sheet/readingPlace";

const HEADER_PX = 40;
const WINDOW_PX = 200;
const LINE_PX = 20;

function rectOf(top: () => number, heightPx: () => number) {
  return () => new DOMRect(0, top(), 100, heightPx());
}

function pageOf(words: string[], { rendered = false, scrolls = true } = {}) {
  const scroller = document.createElement("div");
  if (scrolls) scroller.dataset.scrolls = "";
  scroller.getBoundingClientRect = rectOf(
    () => 0,
    () => WINDOW_PX,
  );
  const sheet = scroller.appendChild(document.createElement("div"));
  const header = sheet.appendChild(document.createElement("div"));
  header.dataset.line = `${FILE_HEADER}`;
  header.getBoundingClientRect = rectOf(
    () => 0,
    () => HEADER_PX,
  );
  const heightsPx = new Map<DrawnFile, number>();
  const draw = (next: DrawnFile) => {
    const heightPx = heightsPx.get(next) ?? 0;
    sheet.getBoundingClientRect = rectOf(
      () => -scroller.scrollTop,
      () => heightPx,
    );
  };
  const drawnAs = (lines: string[], abovePx = 0): DrawnFile => {
    const frames = lines.map((_, index) => {
      const frame = document.createElement("div");
      frame.getBoundingClientRect = rectOf(
        () => abovePx + index * LINE_PX - scroller.scrollTop,
        () => LINE_PX,
      );
      return frame;
    });
    const drawn: DrawnFile = {
      lines,
      rendered,
      elementOn: (range) => range?.end ?? FILE_HEADER,
      frameOf: (_, element) => frames[element - 1],
    };
    heightsPx.set(drawn, abovePx + lines.length * LINE_PX);
    return drawn;
  };
  const scrollTo = (px: number) => {
    scroller.scrollTop = px;
    scroller.dispatchEvent(new Event("scroll"));
  };
  const file = drawnAs(words);
  draw(file);
  const { place, dispose } = createRoot((done) => ({
    place: useReadingPlace(() => sheet),
    dispose: done,
  }));
  flush();
  const putBack = (next: DrawnFile) => {
    draw(next);
    place.putBack(next);
  };
  return { scroller, scrollTo, draw, drawnAs, file, place, putBack, dispose };
}

const WORDS = Array.from({ length: 20 }, (_, index) => `line ${index + 1}`);

const added = (count: number, lines = WORDS) => [
  ...Array.from({ length: count }, (_, index) => `added ${index}`),
  ...lines,
];

function change(page: ReturnType<typeof pageOf>, next: DrawnFile, drawn = page.file) {
  page.place.beforeRedraw(drawn, next);
  page.putBack(next);
}

test("Given a file scrolled down, when lines are added above the line read, then the page scrolls by as much as it moved", () => {
  const page = pageOf(WORDS);
  page.scrollTo(100);
  change(page, page.drawnAs(added(3)));
  expect(page.scroller.scrollTop).toBe(160);
});

test("Given a file scrolled down, when lines are added in the window's upper half, then what shows below them stays", () => {
  const page = pageOf(WORDS);
  page.scrollTo(100);
  change(page, page.drawnAs([...WORDS.slice(0, 8), "new", ...WORDS.slice(8)]));
  expect(page.scroller.scrollTop).toBe(120);
});

test("Given a file scrolled down, when lines are added in the window's lower half, then what shows above them stays", () => {
  const page = pageOf(WORDS);
  page.scrollTo(100);
  change(page, page.drawnAs([...WORDS.slice(0, 13), "new", ...WORDS.slice(13)]));
  expect(page.scroller.scrollTop).toBe(100);
});

test("Given a rendered file that draws its notes at its end, when what's below the window grows, then the page stays", () => {
  const isNote = (line: number) => line % 2 === 0;
  const drawnWith = (page: ReturnType<typeof pageOf>, grownPx: number): DrawnFile => {
    const drawn = page.drawnAs(WORDS);
    const at = (line: number) => (isNote(line) ? 400 + grownPx + line * LINE_PX : line * LINE_PX);
    return {
      ...drawn,
      rendered: true,
      frameOf: (_, element) => {
        const frame = document.createElement("div");
        frame.getBoundingClientRect = rectOf(
          () => at(element) - page.scroller.scrollTop,
          () => LINE_PX,
        );
        return frame;
      },
    };
  };
  const page = pageOf(WORDS, { rendered: true });
  page.scrollTo(100);
  change(page, drawnWith(page, 160), drawnWith(page, 0));
  expect(page.scroller.scrollTop).toBe(100);
});

test("Given no line in the window's lower half, when lines are added above, then the last line stays", () => {
  const page = pageOf(WORDS);
  page.scrollTo(1000);
  change(page, page.drawnAs(added(2)));
  expect(page.scroller.scrollTop).toBe(1040);
});

test("Given the line read rewritten by the change, when lines are added above, then the lines around it place it", () => {
  const page = pageOf(WORDS);
  page.scrollTo(100);
  const rewritten = WORDS.map((line) => (line === "line 8" ? "rewritten" : line));
  change(page, page.drawnAs(added(2, rewritten)));
  expect(page.scroller.scrollTop).toBe(140);
});

test.each(["source", "rendered"])(
  "Given a file's %s view with parts that aren't drawn as the place is read, when the file changes, then a drawn part stays",
  (view) => {
    const page = pageOf(WORDS, { rendered: view === "rendered" });
    page.scrollTo(100);
    const partlyDrawn: DrawnFile = {
      ...page.file,
      frameOf: (sheet, element) =>
        element > 5 && element < 15 ? undefined : page.file.frameOf(sheet, element),
    };
    change(page, page.drawnAs(added(3)), partlyDrawn);
    expect(page.scroller.scrollTop).toBe(160);
  },
);

test("Given no line drawn at all, when the file changes, then the page stays", () => {
  const page = pageOf(WORDS);
  page.scrollTo(100);
  change(page, page.drawnAs(added(3)), { ...page.file, frameOf: () => undefined });
  expect(page.scroller.scrollTop).toBe(100);
});

test("Given lines that no element shows, when the file changes, then a shown line stays", () => {
  const page = pageOf(WORDS);
  page.scrollTo(100);
  const hidden: DrawnFile = {
    ...page.file,
    elementOn: (range) => (range && range.end < 12 ? FILE_HEADER : page.file.elementOn(range)),
  };
  change(page, page.drawnAs(added(3)), hidden);
  expect(page.scroller.scrollTop).toBe(160);
});

test("Given the line read not drawn yet after a change, when it's drawn, then the page scrolls to hold it", () => {
  const page = pageOf(WORDS);
  page.scrollTo(100);
  const next = page.drawnAs(added(3));
  change(page, { ...next, frameOf: () => undefined });
  const before = page.scroller.scrollTop;
  page.putBack(next);
  expect([before, page.scroller.scrollTop]).toEqual([100, 160]);
});

test("Given the line read shown by no element after a change, when the page is put right, then it stays", () => {
  const page = pageOf(WORDS);
  page.scrollTo(100);
  change(page, { ...page.drawnAs(added(3)), elementOn: () => FILE_HEADER });
  expect(page.scroller.scrollTop).toBe(100);
});

test("Given a place held, when drawings above come in later, then the page scrolls by as much again", () => {
  const page = pageOf(WORDS);
  page.scrollTo(100);
  change(page, page.drawnAs(added(3)));
  page.putBack(page.drawnAs(added(3), 300));
  expect(page.scroller.scrollTop).toBe(460);
});

test("Given a browser that shortened the page and scrolled by itself, when the drawings come back, then the line is held", () => {
  const page = pageOf(WORDS);
  page.scrollTo(100);
  const drawn = page.drawnAs(added(3), 300);
  change(page, drawn);
  const shorter = page.drawnAs(added(3));
  page.draw(shorter);
  page.scrollTo(50);
  page.putBack(shorter);
  expect(page.scroller.scrollTop).toBe(160);
});

test("Given a browser that has moved the page along with the line, when it's put right, then nothing is added", () => {
  const page = pageOf(WORDS);
  page.scrollTo(100);
  const next = page.drawnAs(added(3));
  page.place.beforeRedraw(page.file, next);
  page.scroller.scrollTop = 160;
  page.putBack(next);
  expect(page.scroller.scrollTop).toBe(160);
});

test("Given a place held, when the user scrolls, then a later change of size moves nothing", () => {
  const page = pageOf(WORDS);
  page.scrollTo(100);
  change(page, page.drawnAs(added(3)));
  page.scrollTo(20);
  page.putBack(page.drawnAs(added(3)));
  expect(page.scroller.scrollTop).toBe(20);
});

test("Given a place held and a scroll not yet told, when the file changes again, then the line now read stays", () => {
  const page = pageOf(WORDS);
  page.scrollTo(100);
  const second = page.drawnAs(added(3));
  change(page, second);
  page.scroller.scrollTop = 60;
  change(page, page.drawnAs(added(5)), second);
  expect(page.scroller.scrollTop).toBe(100);
});

test("Given a place held, when the file changes again before the drawings come, then the first line read stays", () => {
  const page = pageOf(WORDS);
  page.scrollTo(100);
  const shorter = page.drawnAs(added(3));
  change(page, { ...shorter, frameOf: () => undefined });
  change(page, page.drawnAs(added(5)), shorter);
  expect(page.scroller.scrollTop).toBe(200);
});

test("Given a place held, when another view of the file is drawn, then the page stays", () => {
  const page = pageOf(WORDS);
  page.scrollTo(100);
  const second = page.drawnAs(added(3));
  change(page, second);
  change(page, { ...page.drawnAs(added(6)), rendered: true }, second);
  expect(page.scroller.scrollTop).toBe(160);
});

const grownAt8 = [...WORDS.slice(0, 8), "new 1", "new 2", ...WORDS.slice(8)];

test("Given a line picked in the window, when the text under it grows, then the picked line stays", () => {
  const page = pageOf(WORDS);
  page.scrollTo(100);
  page.place.holdPicked(page.file, { start: 8, end: 8 });
  change(page, page.drawnAs(grownAt8));
  expect(page.scroller.scrollTop).toBe(100);
});

test("Given a line picked, when the user scrolls on before the text under it grows, then what they read below stays", () => {
  const page = pageOf(WORDS);
  page.scrollTo(100);
  page.place.holdPicked(page.file, { start: 8, end: 8 });
  page.scrollTo(120);
  change(page, page.drawnAs(grownAt8));
  expect(page.scroller.scrollTop).toBe(160);
});

test.each([2, 19])(
  "Given line %p picked, out of the window, when the text in the window's upper half grows, then what shows below it stays",
  (line) => {
    const page = pageOf(WORDS);
    page.scrollTo(100);
    page.place.holdPicked(page.file, { start: line, end: line });
    change(page, page.drawnAs(grownAt8));
    expect(page.scroller.scrollTop).toBe(140);
  },
);

test.each<[string, LineRange, (range: LineRange | undefined) => number]>([
  [
    "a line removed in a diff",
    { start: 14, end: 14, side: "old" },
    (at) => (at?.side === "old" ? 8 : (at?.end ?? 0)),
  ],
  [
    "a JSON object of many lines",
    { start: 8, end: 15, jsonPath: "a" },
    (at) => (at?.jsonPath === undefined ? (at?.end ?? 0) : at.start),
  ],
])(
  "Given %s picked, when the page is drawn at another size, then it stays",
  (_, range, elementOn) => {
    const page = pageOf(WORDS);
    page.scrollTo(100);
    const file = { ...page.file, elementOn };
    page.place.holdPicked(file, range);
    page.putBack(file);
    expect(page.scroller.scrollTop).toBe(100);
  },
);

test("Given several lines picked, when a change adds lines among them, then the last one, beside which the card stands, stays", () => {
  const page = pageOf(WORDS);
  page.scrollTo(100);
  page.place.holdPicked(page.file, { start: 8, end: 12 });
  change(page, page.drawnAs([...WORDS.slice(0, 11), "new 1", "new 2", ...WORDS.slice(11)]));
  expect(page.scroller.scrollTop).toBe(140);
});

test("Given a picked line that isn't drawn, when lines are added above, then the page holds what shows", () => {
  const page = pageOf(WORDS);
  page.scrollTo(100);
  page.place.holdPicked({ ...page.file, frameOf: () => undefined }, { start: 8, end: 8 });
  change(page, page.drawnAs(added(3)));
  expect(page.scroller.scrollTop).toBe(160);
});

test("Given a sheet in no page that scrolls, when the file changes, then nothing moves", () => {
  const page = pageOf(WORDS, { scrolls: false });
  page.scrollTo(100);
  change(page, page.drawnAs(added(3)));
  expect(page.scroller.scrollTop).toBe(100);
});

test("Given a place held, when its sheet goes, then nothing moves", () => {
  const page = pageOf(WORDS);
  page.scrollTo(100);
  page.place.beforeRedraw(page.file, page.drawnAs(added(3)));
  page.dispose();
  flush();
  page.putBack(page.drawnAs(added(3)));
  expect(page.scroller.scrollTop).toBe(100);
});
