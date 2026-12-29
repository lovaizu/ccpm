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

type Window = { scroller: Element; topPx: number; bottomPx: number };

type Place = { range: LineRange; topPx: number };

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
  const windowOf = (sheet: HTMLElement) => {
    const scroller = sheet.closest("[data-scrolls]");
    const header = sheet.querySelector(`[data-line="${FILE_HEADER}"]`);
    if (!scroller || !header) return undefined;
    const topPx = header.getBoundingClientRect().bottom;
    return { scroller, topPx, bottomPx: scroller.getBoundingClientRect().bottom };
  };
  const hold = (
    file: DrawnFile,
    readIn: (sheet: HTMLElement, shown: Window) => Place | undefined,
  ) => {
    const sheet = sheetOf();
    const shown = sheet && windowOf(sheet);
    const read = shown && readIn(sheet, shown);
    if (!sheet || !shown || !read) return;
    release();
    const { scroller } = shown;
    const range = withSeen(read.range, file.lines);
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
  const holdMiddle = (file: DrawnFile) =>
    hold(file, (sheet, { topPx, bottomPx }) => {
      const nearest = file.rendered ? nearestBelow : firstFrom;
      const read = nearest(sheet, file, shownLinesOf(file, side), (topPx + bottomPx) / 2);
      if (read === undefined) return undefined;
      const { line } = read;
      return { range: { start: line, end: line, ...(side && { side }) }, topPx: read.topPx };
    });
  onSettled(() => release);
  return {
    beforeRedraw(drawn: DrawnFile, next: DrawnFile): void {
      if (held !== undefined && isScrolledByAnother(held)) release();
      if (drawn.rendered !== next.rendered) release();
      else if (held === undefined) holdMiddle(drawn);
    },
    holdPicked(file: DrawnFile, picked: LineRange): void {
      hold(file, (sheet, { topPx, bottomPx }) => {
        const element = file.elementOn(picked);
        const range = [picked.end, picked.start]
          .map((line) => ({ ...picked, start: line, end: line }))
          .find((edge) => file.elementOn(edge) === element);
        const at = file.frameOf(sheet, element)?.getBoundingClientRect();
        if (!range || !at || at.bottom <= topPx || at.top >= bottomPx) return undefined;
        return { range, topPx: at.top };
      });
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
