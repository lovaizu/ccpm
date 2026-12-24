import { settle } from "../browser";
import { afterEach, beforeEach, expect, spyOn, test } from "bun:test";
import { createComponent } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { Pane, PaneBorder, Panes } from "../../../../src/elements/Panes";
import { mount } from "../mount";

const ROW_PX = 1000;
let rowPx = ROW_PX;
const observing = new Set<() => void>();

// happy-dom's observer never tells of a size, as nothing is laid out, while the standard's tells of
// each change: https://www.w3.org/TR/resize-observer/#processing-model.
class Observer implements ResizeObserver {
  readonly #tell: () => void;
  constructor(callback: ResizeObserverCallback) {
    this.#tell = () => callback([], this);
  }
  observe(): void {
    observing.add(this.#tell);
  }
  unobserve(): void {
    observing.delete(this.#tell);
  }
  disconnect(): void {
    observing.delete(this.#tell);
  }
}
globalThis.ResizeObserver = Observer;

async function resizeRow(toPx: number): Promise<void> {
  rowPx = toPx;
  for (const tell of observing) tell();
  await new Promise((resolve) => requestAnimationFrame(resolve));
  flush();
  await settle();
}

// happy-dom lays nothing out, so a pane takes here the share of the row that its flex-basis asks
// for: https://www.w3.org/TR/css-flexbox-1/#flex-basis-property.
function layOut(this: Element): DOMRect {
  const share = getComputedStyle(this).getPropertyValue("--resizable-panel-size");
  const around = this.parentElement?.closest('[data-slot="resizable-panel"]');
  const roomPx = around ? around.getBoundingClientRect().width : rowPx;
  return new DOMRect(0, 0, (Number.parseFloat(share || "50") / 100) * roomPx, 600);
}

let laidOut: { mockRestore: () => void };
beforeEach(() => {
  rowPx = ROW_PX;
  laidOut = spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(layOut);
});
afterEach(() => laidOut.mockRestore());

// The page shows its panes before the server's word of what it kept comes.
async function show(kept: { hidden: boolean; widthPx?: number }) {
  const [isHidden, setHidden] = createSignal(false);
  const [widthPx, setWidthPx] = createSignal<number>();
  const told: number[] = [];
  const page = await mount(() =>
    createComponent(Panes, {
      get widthsPx() {
        return { list: widthPx() };
      },
      get hidden() {
        return { list: isHidden() };
      },
      onWidthPx: (_id: string, widthPx: number) => told.push(widthPx),
      get children() {
        return [
          createComponent(Pane, {
            id: "list",
            size: "250px",
            min: "160px",
            max: "50%",
            get hidden() {
              return isHidden();
            },
            children: "list",
          }),
          createComponent(PaneBorder, {
            label: "Resize list",
            get hidden() {
              return isHidden();
            },
          }),
          createComponent(Pane, { id: "file", children: "file" }),
        ];
      },
    }),
  );
  setWidthPx(kept.widthPx);
  setHidden(kept.hidden);
  flush();
  await settle();
  const widthOf = (id: string) =>
    Math.round(page.querySelector(`#${id}`)?.getBoundingClientRect().width ?? Number.NaN);
  const border = () => page.querySelector<HTMLElement>('[role="separator"]');
  return {
    told,
    border,
    hide: async (hidden: boolean) => {
      setHidden(hidden);
      flush();
      await settle();
    },
    shown: () => ({
      list: widthOf("list"),
      file: widthOf("file"),
      reachable: page.querySelector("#list")?.hasAttribute("inert") === false,
      border: border()?.hidden === false,
    }),
  };
}

const HIDDEN = { list: 0, file: ROW_PX, reachable: false, border: false };

test("Given a pane shown, when it's hidden, then the pane beside it takes the row, and neither its content nor its border can be reached", async () => {
  const panes = await show({ hidden: false });
  await panes.hide(true);
  expect(panes.shown()).toEqual(HIDDEN);
});

test("Given a pane of a kept width, when the page starts with it hidden, then it's hidden", async () => {
  const panes = await show({ hidden: true, widthPx: 320 });
  expect(panes.shown()).toEqual(HIDDEN);
});

test.each([
  ["no kept width", undefined, 250],
  ["a kept width", 320, 320],
])(
  "Given a pane of %s hidden, when it shows again, then it has the width it had before",
  async (_name, widthPx, list) => {
    const panes = await show({ hidden: false, widthPx });
    await panes.hide(true);
    await panes.hide(false);
    expect(panes.shown()).toEqual({ list, file: ROW_PX - list, reachable: true, border: true });
  },
);

test("Given a pane of a kept width hidden since the page started, when it shows, then it has the kept width", async () => {
  const panes = await show({ hidden: true, widthPx: 320 });
  await panes.hide(false);
  expect(panes.shown()).toEqual({ list: 320, file: 680, reachable: true, border: true });
});

test("Given a pane hidden while the window widened, when it shows, then it has the width it had before", async () => {
  const panes = await show({ hidden: false, widthPx: 320 });
  await panes.hide(true);
  await resizeRow(1600);
  await panes.hide(false);
  expect(panes.shown()).toEqual({ list: 320, file: 1280, reachable: true, border: true });
});

test("Given a pane narrowed with the window, when it's hidden and shows again, then it has the narrowed width", async () => {
  const panes = await show({ hidden: false, widthPx: 400 });
  await resizeRow(500);
  await panes.hide(true);
  await panes.hide(false);
  expect(panes.shown()).toEqual({ list: 200, file: 300, reachable: true, border: true });
});

test("Given a pane shown, when the window narrows until the pane's share is far below its least width, then it keeps the least width", async () => {
  const panes = await show({ hidden: false, widthPx: 200 });
  await resizeRow(350);
  expect(panes.shown()).toEqual({ list: 160, file: 190, reachable: true, border: true });
});

test("Given a pane of a kept width, when it's hidden and shown again, then no width is told, as the user gave none", async () => {
  const panes = await show({ hidden: false, widthPx: 320 });
  await panes.hide(true);
  await panes.hide(false);
  expect(panes.told).toEqual([]);
});

test("Given a pane hidden and shown again, when the user moves its border, then the width they gave is told", async () => {
  const panes = await show({ hidden: false, widthPx: 320 });
  await panes.hide(true);
  await panes.hide(false);
  const key = { key: "ArrowRight", bubbles: true };
  panes.border()?.dispatchEvent(new KeyboardEvent("keydown", key));
  flush();
  panes.border()?.dispatchEvent(new KeyboardEvent("keyup", key));
  await settle();
  expect([panes.told, panes.shown().list]).toEqual([[330], 330]);
});

// As in the page, the lane opens at its kept width.
async function showLaneInside(kept: { lanePx?: number }) {
  const [isHidden, setHidden] = createSignal(false);
  const [lanePx, setLanePx] = createSignal(kept.lanePx);
  const told: number[] = [];
  const inside = () =>
    createComponent(Panes, {
      get widthsPx() {
        return { lane: lanePx() };
      },
      get hiddenBeside() {
        return isHidden();
      },
      onWidthPx: (_id: string, widthPx: number) => told.push(widthPx),
      get children() {
        return [
          createComponent(Pane, { id: "text", min: "320px", children: "text" }),
          createComponent(PaneBorder, { label: "Resize lane" }),
          createComponent(Pane, {
            id: "lane",
            size: kept.lanePx === undefined ? 40 : `${kept.lanePx}px`,
            min: "288px",
            get hiddenBeside() {
              return isHidden();
            },
            children: "lane",
          }),
        ];
      },
    });
  const page = await mount(() =>
    createComponent(Panes, {
      get hidden() {
        return { list: isHidden() };
      },
      get children() {
        return [
          createComponent(Pane, {
            id: "list",
            size: "250px",
            min: "160px",
            get hidden() {
              return isHidden();
            },
            children: "list",
          }),
          createComponent(PaneBorder, { label: "Resize list" }),
          createComponent(Pane, {
            id: "file",
            get children() {
              return inside();
            },
          }),
        ];
      },
    }),
  );
  await settle();
  const widthOf = (id: string) =>
    Math.round(page.querySelector(`#${id}`)?.getBoundingClientRect().width ?? Number.NaN);
  return {
    told,
    hide: async (hidden: boolean, keptLanePx = lanePx()) => {
      setHidden(hidden);
      setLanePx(keptLanePx);
      flush();
      await settle();
    },
    shown: () => ({ text: widthOf("text"), lane: widthOf("lane") }),
  };
}

test.each([
  ["no kept width", undefined, 300],
  ["a kept width", 400, 400],
  ["its least width", 288, 288],
])(
  "Given a lane of %s inside the pane beside a list, when the list is hidden, then the lane keeps its width and the text takes the room",
  async (_name, lanePx, lane) => {
    const panes = await showLaneInside({ lanePx });
    await panes.hide(true);
    expect(panes.shown()).toEqual({ text: ROW_PX - lane, lane });
  },
);

test("Given a list hidden beside a lane, when the list shows again, then the lane keeps its width and the text gives up the room", async () => {
  const panes = await showLaneInside({ lanePx: 400 });
  await panes.hide(true);
  await panes.hide(false);
  expect(panes.shown()).toEqual({ text: 350, lane: 400 });
});

test("Given a list hidden beside a lane too wide for the text's least width once it's back, when the list shows again, then the lane gives way", async () => {
  const panes = await showLaneInside({});
  await panes.hide(true, 600);
  await panes.hide(false);
  expect(panes.shown()).toEqual({ text: 320, lane: 430 });
});

test("Given a lane of no kept width, when its kept width comes as the list is hidden, then the lane takes the kept width", async () => {
  const panes = await showLaneInside({});
  await panes.hide(true, 400);
  expect(panes.shown()).toEqual({ text: 600, lane: 400 });
});

test("Given a lane inside the pane beside a list, when the list is hidden and shown again, then no width of the lane is told, as the user gave none", async () => {
  const panes = await showLaneInside({ lanePx: 400 });
  await panes.hide(true);
  await panes.hide(false);
  expect(panes.told).toEqual([]);
});
