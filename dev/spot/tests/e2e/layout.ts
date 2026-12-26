// What the layout case holds a drawn screen to, and how it reads the screen's boxes. It finds each
// part, header, and card by the role and name that the user meets, so that one that isn't there is
// a fault, however the page's code names and styles it.
import type { ElementHandle, Locator, Page } from "@playwright/test";
import type { Screen } from "./screens";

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
  /** The parts, headers, and cards that the screen must show and doesn't. */
  missing: string[];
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
  const faults = measured.missing.map((name) => `${name} isn't there`);
  faults.push(...overlapping(measured.parts, ""));
  if (measured.sideScrollPx > ROUNDING_PX) {
    faults.push(`the page scrolls ${measured.sideScrollPx} pixels to the side`);
  }
  for (const header of measured.headers) {
    faults.push(...overlapping(header.items, ` in ${header.name}`));
    for (const item of header.items) {
      if (!isWithin(item.box, header.box)) faults.push(`${item.name} runs out of ${header.name}`);
    }
  }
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

type Handles = ElementHandle<Node>[];

type Found = {
  /** The elements that are each part of the page. */
  parts: { name: string; elements: Handles }[];
  /** The controls that each header holds, by which it's found. */
  headers: { name: string; controls: Handles[] }[];
  /** What each card of the lane holds, by which it's found. */
  cards: { name: string; anchors: Handles }[];
};

async function findScreen(page: Page, { hasNoFile, hasForm }: Screen): Promise<Found> {
  const banner = page.getByRole("banner");
  const files = page.getByRole("navigation", { name: "Files", exact: true });
  const lane = page.getByRole("complementary", { name: "Threads", exact: true });
  const button = (within: Page | Locator, name: string | RegExp) =>
    within.getByRole("button", { name, exact: true }).elementHandles();
  const part = async (name: string, locator: Locator) => ({
    name,
    elements: await locator.elementHandles(),
  });
  const header = async (name: string, ...controls: Promise<Handles>[]) => ({
    name,
    controls: await Promise.all(controls),
  });
  // The file is the pane before the border that the user drags to resize the threads.
  const file = page
    .getByRole("separator", { name: "Resize threads", exact: true })
    .locator("xpath=preceding-sibling::*[1]");
  return {
    parts: await Promise.all([
      part("the header", banner),
      part("the file list", files),
      part("the file", file),
      part("the lane", lane),
    ]),
    headers: await Promise.all([
      header("the header", banner.elementHandles()),
      header(
        "the file list's header",
        button(files, /^(Expand|Collapse) all folders$/),
        // It lies over the panes, in neither of them, so it counts as one of this header's.
        button(page, "Hide file list"),
      ),
      header(
        "the lane's header",
        button(lane, /^(Comment on the file|Ask Claude Code)$/),
        button(lane, "Clear comments"),
      ),
      ...(hasNoFile === true
        ? []
        : [
            header(
              "the file's header",
              page.getByRole("heading", { level: 2 }).elementHandles(),
              button(page, "Close file"),
            ),
          ]),
    ]),
    cards: await Promise.all([
      // A thread's card opens and folds by the button in its heading.
      part("a thread's card", lane.getByRole("heading").getByRole("button")),
      ...(hasForm === true
        ? [
            part(
              "the comment form's card",
              lane.getByRole("textbox", { name: /^(Comment on |Ask Claude Code$)/ }),
            ),
          ]
        : []),
    ]).then((found) => found.map(({ name, elements }) => ({ name, anchors: elements }))),
  };
}

function readScreen(found: {
  parts: { name: string; elements: Node[] }[];
  headers: { name: string; controls: Node[][] }[];
  cards: { name: string; anchors: Node[] }[];
}): Omit<Measured, "textWidthPx"> {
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

  // A line or a frame that the user sees, as a transparent border only keeps room.
  const draws = (element: Element, side: "Top" | "Right" | "Bottom" | "Left") => {
    const style = getComputedStyle(element);
    const color = style[`border${side}Color`];
    return (
      style[`border${side}Style`] !== "none" &&
      parseFloat(style[`border${side}Width`]) > 0 &&
      color !== "transparent" &&
      !/(^rgba\(.*, 0|\/ 0)\)$/.test(color)
    );
  };
  // A header is the nearest strip around its control that a line closes below.
  const stripOf = (control: Element): Element | null => {
    let each = control.tagName === "HEADER" ? control : control.parentElement;
    while (each && !draws(each, "Bottom")) each = each.parentElement;
    return each;
  };
  const lane = found.parts.find(({ name }) => name === "the lane")?.elements[0];
  // A card is the widest frame around what it holds, short of the lane.
  const frameOf = (anchor: Element): Element | null => {
    let frame: Element | null = null;
    for (let each: Element | null = anchor; each && each !== lane; each = each.parentElement) {
      if ((["Top", "Right", "Bottom", "Left"] as const).every((side) => draws(each, side))) {
        frame = each;
      }
    }
    return frame;
  };
  const elementsOf = (nodes: Node[]) => nodes.filter((node) => node instanceof Element);

  const missing: string[] = [];
  const parts = found.parts.flatMap(({ name, elements }) => {
    const [element] = elementsOf(elements);
    const box = element && clipped(boxOf(element.getBoundingClientRect()), element, null);
    if (!element || !box || !isShown(element) || box.right - box.left <= 1) {
      missing.push(name);
      return [];
    }
    return [{ name, box }];
  });

  const headers = found.headers.flatMap(({ name, controls }) => {
    const held = controls.map((each) => elementsOf(each).find(isShown));
    const strip = held[0] && stripOf(held[0]);
    if (!strip || held.includes(undefined)) {
      missing.push(name);
      return [];
    }
    const items = itemsIn(strip);
    // A control that lies over the header without being in it.
    for (const control of held) {
      if (control && control !== strip && !strip.contains(control)) {
        items.push({ name: `"${nameOf(control)}"`, box: boxOf(control.getBoundingClientRect()) });
      }
    }
    return [{ name, box: boxOf(strip.getBoundingClientRect()), items }];
  });

  const cards = new Map<Element, Named>();
  for (const { name, anchors } of found.cards) {
    const frames = elementsOf(anchors)
      .map(frameOf)
      .filter((frame) => frame !== null && isShown(frame));
    if (frames.length === 0) missing.push(name);
    for (const frame of frames) {
      if (frame === null) continue;
      const box = boxOf(frame.getBoundingClientRect());
      cards.set(frame, { name: `the card "${nameOf(frame)}"`, box });
    }
  }

  const laneBox = parts.find(({ name }) => name === "the lane")?.box;
  return {
    parts,
    sideScrollPx: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    headers,
    lane: laneBox ?? { left: 0, top: 0, right: 0, bottom: 0 },
    cards: [...cards.values()],
    missing,
  };
}

async function measuredOnce(page: Page, screen: Screen): Promise<Measured> {
  const read = await page.evaluate(readScreen, await findScreen(page, screen));
  const width = (await screen.textOf?.(page).boundingBox())?.width;
  return width === undefined ? read : { ...read, textWidthPx: width };
}

// The panes take their widths over several frames, and a screen read on the way may hold what the
// one drawn doesn't, so it's read until it stays.
export async function measuredOf(page: Page, screen: Screen): Promise<Measured> {
  let measured = await measuredOnce(page, screen);
  for (let reads = 0; reads < MOST_READS; reads++) {
    await page.waitForTimeout(STILL_MS);
    const next = await measuredOnce(page, screen);
    if (JSON.stringify(next) === JSON.stringify(measured)) return next;
    measured = next;
  }
  throw new Error("the screen kept moving, so its layout can't be read");
}
