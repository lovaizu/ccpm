import { onSettled } from "solid-js";
import type { LineRange } from "../../../../../plugins/spot/contract/thread";
import { FILE_HEADER } from "./kind";
import { rangeNow, withSeen } from "./linesSeen";
import type { Frame } from "./textPick";

export type DrawnFile = {
  lines: string[];
  rendered: boolean;
  elementOn: (range: LineRange | undefined) => number;
  frameOf: (sheet: HTMLElement, element: number) => HTMLElement | undefined;
  framesIn: (sheet: HTMLElement) => Frame[];
};

type Held = {
  range: LineRange;
  topPx: number;
  sheet: HTMLElement;
  scroller: Element;
  leftAtPx: number;
  leftHeightPx: number;
};

function firstInWindow(frames: Frame[], topPx: number, bottomPx: number): LineRange | undefined {
  const down = frames
    .map(({ element, lines }) => ({ lines, atPx: element.getBoundingClientRect().top }))
    .filter(({ atPx }) => atPx < bottomPx)
    .toSorted((one, other) => one.atPx - other.atPx);
  const first = down.find(({ atPx }) => atPx >= topPx) ?? down.at(-1);
  return first && { ...first.lines, end: first.lines.start };
}

export function useReadingPlace(sheetOf: () => HTMLElement | undefined) {
  let held: Held | undefined;
  const heightPxOf = (sheet: HTMLElement) => sheet.getBoundingClientRect().height;
  const topPxOf = (sheet: HTMLElement, file: DrawnFile, range: LineRange) => {
    const element = file.elementOn(rangeNow(range, file.lines));
    if (element === FILE_HEADER) return undefined;
    return file.frameOf(sheet, element)?.getBoundingClientRect().top;
  };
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
    const first = firstInWindow(
      file.framesIn(sheet),
      header.getBoundingClientRect().bottom,
      scroller.getBoundingClientRect().bottom,
    );
    const range = first && withSeen(first, file.lines);
    const topPx = range && topPxOf(sheet, file, range);
    if (range === undefined || topPx === undefined) return;
    held = {
      range,
      topPx,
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
      const topPx = topPxOf(held.sheet, file, held.range);
      if (topPx === undefined) return;
      const movedPx = topPx - held.topPx;
      if (Math.abs(movedPx) >= 0.5) held.scroller.scrollTop += movedPx;
      held.leftAtPx = held.scroller.scrollTop;
      held.leftHeightPx = heightPxOf(held.sheet);
    },
  };
}
