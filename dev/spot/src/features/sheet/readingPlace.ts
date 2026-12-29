import { onSettled } from "solid-js";
import type { LineRange } from "../../../../../plugins/spot/contract/thread";
import { FILE_HEADER } from "./kind";
import { rangeNow, withSeen } from "./linesSeen";

export type DrawnFile = {
  lines: string[];
  rendered: boolean;
  elementOn: (range: LineRange | undefined) => number;
  frameOf: (sheet: HTMLElement, element: number) => HTMLElement | undefined;
};

type Held = {
  range: LineRange;
  topPx: number;
  sheet: HTMLElement;
  scroller: Element;
  leftAtPx: number;
  leftHeightPx: number;
};

type Shown = { line: number; element: number };

function shownLinesOf(file: DrawnFile, side: LineRange["side"]): Shown[] {
  const shown: Shown[] = [];
  file.lines.forEach((_, index) => {
    const line = index + 1;
    const element = file.elementOn({ start: line, end: line, ...(side && { side }) });
    if (element !== FILE_HEADER && element !== shown.at(-1)?.element) {
      shown.push({ line, element });
    }
  });
  return shown;
}

type Read = { line: number; topPx: number };

function firstDrawn(
  sheet: HTMLElement,
  file: DrawnFile,
  shown: Shown[],
): (Read & { after: number }) | undefined {
  for (const [index, { line, element }] of shown.entries()) {
    const frame = file.frameOf(sheet, element);
    if (frame !== undefined) {
      return { line, topPx: frame.getBoundingClientRect().top, after: index + 1 };
    }
  }
  return undefined;
}

function nearestBelow(
  sheet: HTMLElement,
  file: DrawnFile,
  shown: Shown[],
  fromPx: number,
): Read | undefined {
  let first: Read | undefined;
  let last: Read | undefined;
  for (const { line, element } of shown) {
    const topPx = file.frameOf(sheet, element)?.getBoundingClientRect().top;
    if (topPx === undefined) continue;
    if (topPx >= fromPx && topPx < (first?.topPx ?? Infinity)) first = { line, topPx };
    if (topPx < fromPx && topPx > (last?.topPx ?? -Infinity)) last = { line, topPx };
  }
  return first ?? last;
}

function firstFrom(
  sheet: HTMLElement,
  file: DrawnFile,
  shown: Shown[],
  fromPx: number,
): Read | undefined {
  let low = 0;
  let high = shown.length;
  let first: Read | undefined;
  let last: Read | undefined;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    const found = firstDrawn(sheet, file, shown.slice(middle, high));
    if (found === undefined) {
      high = middle;
    } else if (found.topPx < fromPx) {
      low = middle + found.after;
      last = found;
    } else {
      high = middle;
      first = found;
    }
  }
  return first ?? last;
}

export function useReadingPlace(sheetOf: () => HTMLElement | undefined, side?: "new") {
  let held: Held | undefined;
  const heightPxOf = (sheet: HTMLElement) => sheet.getBoundingClientRect().height;
  const isScrolledByAnother = (place: Held) =>
    Math.abs(place.scroller.scrollTop - place.leftAtPx) >= 1 &&
    heightPxOf(place.sheet) === place.leftHeightPx;
  const release = () => {
    held?.scroller.removeEventListener("scroll", onScroll);
    held = undefined;
  };
  const onScroll = () => {
    if (held !== undefined && isScrolledByAnother(held)) release();
  };
  const hold = (file: DrawnFile): void => {
    const sheet = sheetOf();
    const scroller = sheet?.closest("[data-scrolls]");
    const header = sheet?.querySelector(`[data-line="${FILE_HEADER}"]`);
    if (!sheet || !scroller || !header) return;
    const fromPx =
      (header.getBoundingClientRect().bottom + scroller.getBoundingClientRect().bottom) / 2;
    const shown = shownLinesOf(file, side);
    const read = file.rendered
      ? nearestBelow(sheet, file, shown, fromPx)
      : firstFrom(sheet, file, shown, fromPx);
    if (read === undefined) return;
    const range = withSeen({ start: read.line, end: read.line, ...(side && { side }) }, file.lines);
    held = {
      range,
      topPx: read.topPx,
      sheet,
      scroller,
      leftAtPx: scroller.scrollTop,
      leftHeightPx: heightPxOf(sheet),
    };
    scroller.addEventListener("scroll", onScroll);
  };
  onSettled(() => release);
  return {
    beforeRedraw(drawn: DrawnFile, next: DrawnFile): void {
      if (held !== undefined && isScrolledByAnother(held)) release();
      if (drawn.rendered !== next.rendered) release();
      else if (held === undefined) hold(drawn);
    },
    putBack(file: DrawnFile): void {
      if (held === undefined) return;
      const { sheet } = held;
      const element = file.elementOn(rangeNow(held.range, file.lines));
      if (element === FILE_HEADER) return;
      const frame = file.frameOf(sheet, element);
      if (frame === undefined) return;
      const movedPx = frame.getBoundingClientRect().top - held.topPx;
      if (Math.abs(movedPx) >= 0.5) held.scroller.scrollTop += movedPx;
      held.leftAtPx = held.scroller.scrollTop;
      held.leftHeightPx = heightPxOf(sheet);
    },
  };
}
