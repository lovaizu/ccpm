// What the layout case holds a drawn screen to, and how it reads the screen's boxes.
import type { Locator, Page } from "@playwright/test";

/** Positions in CSS pixels from the window's top left. */
export type Box = { left: number; top: number; right: number; bottom: number };

type Named = { name: string; box: Box };

export type Measured = {
  /** The header, the file list, the file, and the lane. */
  parts: Named[];
  sideScrollPx: number;
  headers: (Named & { items: Named[] })[];
  lane: Box;
  cards: Named[];
  textWidthPx?: number;
};

const ROUNDING_PX = 1;

const STILL_MS = 300;
const MOST_READS = 20;

// 20 full-width characters at the page's 16 pixels, about where studies of Japanese find that
// reading stops getting faster: a floor against a fault, not a width to aim at.
export const MIN_TEXT_PX = 320;

function overlap(one: Box, other: Box): boolean {
  const width = Math.min(one.right, other.right) - Math.max(one.left, other.left);
  const height = Math.min(one.bottom, other.bottom) - Math.max(one.top, other.top);
  return width > ROUNDING_PX && height > ROUNDING_PX;
}

function overlapping(named: Named[], where: string): string[] {
  return named.flatMap((one, index) =>
    named
      .slice(index + 1)
      .filter((other) => overlap(one.box, other.box))
      .map((other) => `${one.name} overlaps ${other.name}${where}`),
  );
}

function isWithin(inner: Box, outer: Box): boolean {
  return (
    inner.left >= outer.left - ROUNDING_PX &&
    inner.right <= outer.right + ROUNDING_PX &&
    inner.top >= outer.top - ROUNDING_PX &&
    inner.bottom <= outer.bottom + ROUNDING_PX
  );
}

// The lane scrolls, so a card may reach below what it shows.
function isWithinLane(card: Box, lane: Box): boolean {
  return isWithin({ ...card, bottom: lane.bottom }, lane);
}

export function layoutFaultsOf(measured: Measured, minTextPx?: number): string[] {
  const faults = overlapping(measured.parts, "");
  if (measured.sideScrollPx > ROUNDING_PX) {
    faults.push(`the page scrolls ${measured.sideScrollPx} pixels to the side`);
  }
  for (const header of measured.headers) {
    faults.push(...overlapping(header.items, ` in ${header.name}`));
    for (const item of header.items) {
      if (!isWithin(item.box, header.box)) faults.push(`${item.name} runs out of ${header.name}`);
    }
  }
  if (measured.cards.length === 0) faults.push("the lane shows no card and no form");
  for (const card of measured.cards) {
    if (!isWithinLane(card.box, measured.lane)) faults.push(`${card.name} runs out of the lane`);
  }
  faults.push(...overlapping(measured.cards, ""));
  const width = measured.textWidthPx;
  if (minTextPx !== undefined && (width === undefined || width < minTextPx)) {
    faults.push(`the file's text has ${width ?? 0} pixels, less than ${minTextPx}`);
  }
  return faults;
}

function readScreen(): Omit<Measured, "textWidthPx"> {
  const boxOf = ({ left, top, right, bottom }: DOMRect): Box => ({ left, top, right, bottom });
  const clipped = (box: Box, element: Element, until: Element | null): Box => {
    let { left, top, right, bottom } = box;
    for (let each: Element | null = element; each && each !== until; each = each.parentElement) {
      const style = getComputedStyle(each);
      const rect = each.getBoundingClientRect();
      if (style.overflowX !== "visible") {
        left = Math.max(left, rect.left);
        right = Math.min(right, rect.right);
      }
      if (style.overflowY !== "visible") {
        top = Math.max(top, rect.top);
        bottom = Math.min(bottom, rect.bottom);
      }
    }
    return { left, top, right, bottom };
  };
  const isShown = (element: Element) => {
    const style = getComputedStyle(element);
    const { width, height } = element.getBoundingClientRect();
    // A label for screen readers alone is a box of one pixel.
    const isForReaders = style.position === "absolute" && width <= 1 && height <= 1;
    return style.display !== "none" && style.visibility !== "hidden" && !isForReaders;
  };
  const nameOf = (element: Element) =>
    (element.getAttribute("aria-label") ?? element.textContent ?? "").trim().slice(0, 40) ||
    element.tagName.toLowerCase();

  const itemsIn = (header: Element): Named[] => {
    const items: Named[] = [];
    const walk = (element: Element) => {
      if (!isShown(element)) return;
      if (element.matches("button, a, label, summary")) {
        const box = boxOf(element.getBoundingClientRect());
        if (box.right > box.left) items.push({ name: `"${nameOf(element)}"`, box });
        return;
      }
      for (const node of element.childNodes) {
        if (node instanceof Element) walk(node);
        else if (node.textContent?.trim()) {
          const range = document.createRange();
          range.selectNodeContents(node);
          const box = clipped(boxOf(range.getBoundingClientRect()), element, header);
          items.push({ name: `"${node.textContent.trim().slice(0, 40)}"`, box });
        }
      }
    };
    for (const child of header.children) walk(child);
    return items;
  };

  // The hidden file list keeps its header, clipped to no width.
  const hasRoom = (element: Element) => {
    const box = clipped(boxOf(element.getBoundingClientRect()), element, null);
    return box.right - box.left > 1 && box.bottom - box.top > 1;
  };
  const headerElements = [...document.querySelectorAll("header, .sticky.top-0.z-20")].filter(
    (each) => isShown(each) && hasRoom(each),
  );
  const headerNameOf = (element: Element) => {
    if (element.tagName === "HEADER") return "the header";
    if (element.closest("#lane")) return "the lane's header";
    return element.closest("nav") ? "the file list's header" : "the file's header";
  };
  const headers = headerElements.map((element) => ({
    name: headerNameOf(element),
    box: boxOf(element.getBoundingClientRect()),
    items: itemsIn(element),
  }));

  // The button that hides the file list lies over the panes, in neither of them, so it counts as
  // one of the buttons of the header that it lies over.
  const toggle = document.querySelector(
    'button[aria-label="Hide file list"], button[aria-label="Show file list"]',
  );
  if (toggle !== null) {
    const box = boxOf(toggle.getBoundingClientRect());
    const under = headers.find(
      (each) =>
        each.name !== "the header" &&
        box.left < each.box.right &&
        box.right > each.box.left &&
        box.top < each.box.bottom &&
        box.bottom > each.box.top,
    );
    under?.items.push({ name: `"${nameOf(toggle)}"`, box });
  }

  const lane = document.getElementById("lane");
  const file = lane?.previousElementSibling?.previousElementSibling;
  if (!lane || !file) throw new Error("the page shows no file pane and lane");
  const part = (name: string, element: Element | null): Named[] => {
    if (element === null || !isShown(element)) return [];
    const box = clipped(boxOf(element.getBoundingClientRect()), element, null);
    return box.right - box.left > 1 ? [{ name, box }] : [];
  };
  const cards = [...lane.querySelectorAll(".rounded-panel.bg-float")]
    .filter((card) => isShown(card) && card.getBoundingClientRect().height > 0)
    .map((card) => ({
      name: `the card "${nameOf(card)}"`,
      box: boxOf(card.getBoundingClientRect()),
    }));
  return {
    parts: [
      ...part("the header", document.querySelector("header")),
      ...part("the file list", document.querySelector('nav[aria-label="Files"]')),
      ...part("the file", file),
      ...part("the lane", lane),
    ],
    sideScrollPx: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    headers,
    lane: boxOf(lane.getBoundingClientRect()),
    cards,
  };
}

async function measuredOnce(page: Page, text: Locator | undefined): Promise<Measured> {
  const screen = await page.evaluate(readScreen);
  const width = (await text?.boundingBox())?.width;
  return width === undefined ? screen : { ...screen, textWidthPx: width };
}

// The panes take their widths over several frames, and a screen read on the way may hold what the
// one drawn doesn't, so it's read until it stays.
export async function measuredOf(page: Page, text: Locator | undefined): Promise<Measured> {
  let measured = await measuredOnce(page, text);
  for (let reads = 0; reads < MOST_READS; reads++) {
    await page.waitForTimeout(STILL_MS);
    const next = await measuredOnce(page, text);
    if (JSON.stringify(next) === JSON.stringify(measured)) return next;
    measured = next;
  }
  throw new Error("the screen kept moving, so its layout can't be read");
}
