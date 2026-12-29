import { afterEach, beforeEach, expect, jest, spyOn, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import * as v from "valibot";
import { displayAsInBrowser } from "../displays";

const PICKER = "../../../../../plugins/spot/server/picker";

const SHOWN = '<section>\n  <h1><em>Deck</em></h1>\n</section>\n<p title="a &amp; b">plain</p>\n';

GlobalRegistrator.register({ url: "http://127.0.0.1:7612/html/key/deck.html" });
displayAsInBrowser();

let observed: unknown;
let handEntries: (names: string[]) => void = () => {};
Object.defineProperty(globalThis, "PerformanceObserver", {
  value: class {
    constructor(callback: (list: { getEntries: () => { name: string }[] }) => void) {
      handEntries = (names) => callback({ getEntries: () => names.map((name) => ({ name })) });
    }
    observe(options: unknown) {
      observed = options;
    }
  },
});
const pickerElement = document.createElement("script");
pickerElement.setAttribute("data-spot-shown", SHOWN);
document.head.append(pickerElement);
await import(PICKER);

let heard: string[];
let told: unknown[];
const hear = (event: Event) => heard.push(event.type);
const tell = (event: MessageEvent) => told.push(event.data);

beforeEach(() => {
  jest.useFakeTimers();
  heard = [];
  told = [];
  document.body.innerHTML =
    '<section data-spot-at="1:1"><h1 data-spot-at="2:3"><em>Deck</em></h1></section><p>plain</p>';
  for (const type of ["click", "pointerdown", "keydown"]) document.addEventListener(type, hear);
});

afterEach(async () => {
  fromPage({ spot: "marks", marks: [], source: SHOWN });
  location.hash = "";
  await delivered();
  window.dispatchEvent(new WheelEvent("wheel"));
  document.documentElement.scrollTop = 0;
  document.documentElement.style.cssText = "";
  document.body.style.cssText = "";
  Reflect.deleteProperty(document, "scrollingElement");
  for (const type of ["click", "pointerdown", "keydown"]) document.removeEventListener(type, hear);
  window.removeEventListener("message", tell);
  fromPage({ spot: "point", on: false });
  getSelection()?.removeAllRanges();
  jest.useRealTimers();
});

function fromPage(data: unknown, source: Window | null = window): void {
  window.dispatchEvent(new MessageEvent("message", { data, source }));
}

async function delivered(): Promise<void> {
  await Promise.resolve();
  jest.advanceTimersByTime(10);
}

async function toldAfter(act: () => void): Promise<unknown[]> {
  window.addEventListener("message", tell);
  act();
  await delivered();
  return told;
}

const htmlElement = (found: Element | null) => v.parse(v.instance(HTMLElement), found);
const em = () => htmlElement(document.querySelector("em"));
const plain = () => htmlElement(document.querySelector("p"));
const light = () => htmlElement(document.documentElement.lastElementChild);
const lit = () => light().style.pointerEvents === "none";

test("Given Point off, when a part is clicked, then the file's own handler hears the click, and the page is told nothing", async () => {
  expect(await toldAfter(() => em().click())).toEqual([]);
  expect(heard).toEqual(["click"]);
});

test("Given Point on, when a part inside a marked element is clicked, then the page is told the marks of the elements that hold it, nearest first, with the source the frame shows, and the file's own handler hears nothing", async () => {
  fromPage({ spot: "point", on: true });
  expect(await toldAfter(() => em().click())).toEqual([
    { spot: "picked", marks: ["2:3", "1:1"], shown: SHOWN },
  ]);
  expect(heard).toEqual([]);
});

test("Given a part picked, when another is clicked, then the file's own handler hears it, as the pick turned Point off", () => {
  fromPage({ spot: "point", on: true });
  em().click();
  plain().click();
  expect(heard).toEqual(["click"]);
});

test("Given Point on, when an element that no marked element holds is clicked, then the page is told no marks", async () => {
  fromPage({ spot: "point", on: true });
  expect(await toldAfter(() => plain().click())).toEqual([
    { spot: "picked", marks: [], shown: SHOWN },
  ]);
});

test("Given Point on, when a part is pressed, then the file's own handler hears no press", () => {
  fromPage({ spot: "point", on: true });
  em().dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  expect(heard).toEqual([]);
});

test("Given Point off, when a part is pressed, then the file's own handler hears the press", () => {
  em().dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  expect(heard).toEqual(["pointerdown"]);
});

test("Given Point on, when the pointer passes over a part, then the light lies over the file", () => {
  fromPage({ spot: "point", on: true });
  em().dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
  expect(lit()).toBe(true);
});

test("Given a part lit, when the pointer passes over an element that no marked element holds, then the light goes", () => {
  fromPage({ spot: "point", on: true });
  em().dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
  plain().dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
  expect(lit()).toBe(false);
});

test("Given Point off, when the pointer passes over a part, then no light shows", () => {
  em().dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
  expect(lit()).toBe(false);
});

test("Given a part lit, when the file scrolls, then the light stays", () => {
  fromPage({ spot: "point", on: true });
  em().dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
  document.dispatchEvent(new Event("scroll"));
  expect(lit()).toBe(true);
});

test("Given Point off, when the file scrolls, then no light shows", () => {
  document.dispatchEvent(new Event("scroll"));
  expect(lit()).toBe(false);
});

test("Given a part lit, when the page turns Point off, then the light goes, and a click reaches the file's own handler", () => {
  fromPage({ spot: "point", on: true });
  em().dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
  fromPage({ spot: "point", on: false });
  em().click();
  expect({ lit: lit(), heard }).toEqual({ lit: false, heard: ["click"] });
});

test("Given Point on, when Esc is pressed, then the page is told Point is off, and the file's own handler hears no key", async () => {
  fromPage({ spot: "point", on: true });
  const esc = () =>
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  expect(await toldAfter(esc)).toEqual([{ spot: "point", on: false }]);
  expect(heard).toEqual([]);
});

test("Given Point on, when another key is pressed, then the file's own handler hears it", () => {
  fromPage({ spot: "point", on: true });
  document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
  expect(heard).toEqual(["keydown"]);
});

test("Given Point off, when Esc is pressed, then the file's own handler hears it", () => {
  document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  expect(heard).toEqual(["keydown"]);
});

test("Given a message to turn Point on from a window other than the page, when a part is clicked, then the file's own handler hears it", () => {
  fromPage({ spot: "point", on: true }, null);
  em().click();
  expect(heard).toEqual(["click"]);
});

test("Given a message from the page that isn't an object, when a part is clicked, then the file's own handler hears it", () => {
  fromPage("point");
  em().click();
  expect(heard).toEqual(["click"]);
});

test("Given a message from the page of null, when a part is clicked, then the file's own handler hears it", () => {
  fromPage(null);
  em().click();
  expect(heard).toEqual(["click"]);
});

test("Given a message from the page whose on isn't true or false, when a part is clicked, then the file's own handler hears it", () => {
  fromPage({ spot: "point", on: "yes" });
  em().click();
  expect(heard).toEqual(["click"]);
});

test("Given a message from the page of another kind, when a part is clicked, then the file's own handler hears it", () => {
  fromPage({ spot: "picked", on: true });
  em().click();
  expect(heard).toEqual(["click"]);
});

function showSlide(): void {
  document.body.innerHTML =
    '<section data-spot-at="1:1">\n  <h1 data-spot-at="2:3"><em>Deck</em></h1>\n  ' +
    '<p data-spot-at="3:3">One two</p>\n</section><p id="drawn">plain</p>';
}

const textOf = (selector: string) =>
  v.parse(v.instance(Text), document.querySelector(selector)?.firstChild);

function select(start: Node, startOffset: number, end: Node, endOffset: number): Range {
  const range = document.createRange();
  range.setStart(start, startOffset);
  range.setEnd(end, endOffset);
  getSelection()?.removeAllRanges();
  getSelection()?.addRange(range);
  return range;
}

const press = (element: Element | null) =>
  element?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));

const LET_GO = { x: 140, y: 32 };

function selectAndClick(
  start: Node,
  startOffset: number,
  end: Node,
  endOffset: number,
): Promise<unknown[]> {
  press(start.parentElement);
  const common = select(start, startOffset, end, endOffset).commonAncestorContainer;
  const target = common instanceof HTMLElement ? common : common.parentElement;
  const click = new MouseEvent("click", { bubbles: true, clientX: LET_GO.x, clientY: LET_GO.y });
  return toldAfter(() => target?.dispatchEvent(click));
}

test("Given Point off, when a click ends a selection in a paragraph, then the page is told the words, the source shown, the point let go, and their elements' marks, nearest first, as both first and last", async () => {
  showSlide();
  expect(await selectAndClick(textOf("p"), 4, textOf("p"), 7)).toEqual([
    {
      spot: "selected",
      first: ["3:3", "1:1"],
      last: ["3:3", "1:1"],
      text: "two",
      shown: SHOWN,
      ...LET_GO,
    },
  ]);
});

test("Given Point off, when a click ends a selection in a paragraph, then the file's own handler hears the press and the click", async () => {
  showSlide();
  await selectAndClick(textOf("p"), 4, textOf("p"), 7);
  expect(heard).toEqual(["pointerdown", "click"]);
});

test("Given Point off, when a click ends a selection from the heading into the paragraph below it, then the page is told the marks around the heading's text first and the paragraph's last, with the text between", async () => {
  showSlide();
  expect(await selectAndClick(textOf("em"), 1, textOf("p"), 3)).toEqual([
    {
      spot: "selected",
      first: ["2:3", "1:1"],
      last: ["3:3", "1:1"],
      text: "eck\n  One",
      shown: SHOWN,
      ...LET_GO,
    },
  ]);
});

test("Given Point off, when a click ends a selection of the heading that ends where the paragraph starts, as a triple click leaves it, then the page is told the heading's marks as the last, with the heading's text alone", async () => {
  showSlide();
  expect(await selectAndClick(textOf("em"), 0, textOf("p"), 0)).toEqual([
    {
      spot: "selected",
      first: ["2:3", "1:1"],
      last: ["2:3", "1:1"],
      text: "Deck",
      shown: SHOWN,
      ...LET_GO,
    },
  ]);
});

test("Given Point off, when a click ends a selection of text that no marked element holds, then the page is told no marks, with the text", async () => {
  showSlide();
  expect(await selectAndClick(textOf("#drawn"), 0, textOf("#drawn"), 5)).toEqual([
    { spot: "selected", first: [], last: [], text: "plain", shown: SHOWN, ...LET_GO },
  ]);
});

test("Given Point off, when a click ends a selection of white space alone, then the page is told nothing, and the file's own handler hears the click", async () => {
  showSlide();
  expect(await selectAndClick(textOf("section"), 0, textOf("section"), 3)).toEqual([]);
  expect(heard).toEqual(["pointerdown", "click"]);
});

test("Given Point off, when a press on a text puts the caret there and a click follows, then the page is told nothing", async () => {
  showSlide();
  expect(
    await toldAfter(() => {
      press(em());
      getSelection()?.collapse(textOf("em"), 1);
      em().click();
    }),
  ).toEqual([]);
});

test("Given a click that ended a selection told the page, when a part is pressed and clicked with the selection standing, as a slide's Next button is, then the page is told nothing, and the file's own handler hears the click", async () => {
  showSlide();
  await selectAndClick(textOf("p"), 4, textOf("p"), 7);
  told = [];
  heard = [];
  expect(
    await toldAfter(() => {
      press(em());
      em().click();
    }),
  ).toEqual([]);
  expect(heard).toEqual(["pointerdown", "click"]);
});

test("Given a click that ended a selection told the page, when a click with no press comes with the selection standing, as a key on a button gives it, then the page is told nothing", async () => {
  showSlide();
  await selectAndClick(textOf("p"), 4, textOf("p"), 7);
  told = [];
  expect(await toldAfter(() => em().click())).toEqual([]);
});

test("Given a selection that no press made, as keys make it, when a part is pressed and clicked, then the page is told nothing", async () => {
  showSlide();
  select(textOf("p"), 4, textOf("p"), 7);
  expect(
    await toldAfter(() => {
      press(em());
      em().click();
    }),
  ).toEqual([]);
});

test("Given a click that ended a selection told the page, when a click ends a selection of other words, then the page is told the other words", async () => {
  showSlide();
  await selectAndClick(textOf("p"), 4, textOf("p"), 7);
  told = [];
  expect(await selectAndClick(textOf("p"), 0, textOf("p"), 3)).toEqual([
    {
      spot: "selected",
      first: ["3:3", "1:1"],
      last: ["3:3", "1:1"],
      text: "One",
      shown: SHOWN,
      ...LET_GO,
    },
  ]);
});

function toldOnReload(): Promise<unknown[]> {
  fromPage({ spot: "reload" });
  return toldAfter(() => {});
}

function partScrolling(room: () => number): HTMLElement {
  const part = document.createElement("div");
  let top = 0;
  Object.defineProperty(part, "scrollTop", {
    get: () => top,
    set: (value: number) => {
      top = Math.min(value, room());
    },
  });
  document.body.append(part);
  return part;
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

test("Given the picker loaded, when it starts, then it observes each file that the frame loads, those loaded before it among them", () => {
  expect(observed).toEqual({ type: "resource", buffered: true });
});

test("Given the frame loaded files from spot's server and from another site, when the browser hands the picker their entries, then the page is told the address of each from spot's server alone", async () => {
  const told = await toldAfter(() =>
    handEntries([
      "http://127.0.0.1:7612/html/key/deck.css",
      "https://cdn.example/reveal.js",
      "http://127.0.0.1:7612/html/key/images/a%20b.png?v=1",
    ]),
  );
  expect(told).toEqual([
    { spot: "used", addresses: ["/html/key/deck.css", "/html/key/images/a%20b.png"] },
  ]);
});

test("Given the frame loaded files from another site alone, when the browser hands the picker their entries, then the page is told nothing", async () => {
  expect(await toldAfter(() => handEntries(["https://cdn.example/reveal.js"]))).toEqual([]);
});

test("Given the file scrolled, a part in it scrolled and a slide in the address's #, when the page shows the file again, then the picker tells it the # and how far each scrolled", async () => {
  const part = partScrolling(() => 500);
  document.body.children[0]?.after(part);
  part.scrollTop = 40;
  document.documentElement.scrollTop = 120;
  location.hash = "#/3";
  const told = await toldOnReload();
  location.hash = "";
  expect(told).toEqual([
    {
      spot: "place",
      hash: "#/3",
      scrolls: [
        { at: [], left: 0, top: 120 },
        { at: [1, 1], left: 0, top: 40 },
      ],
    },
  ]);
});

test("Given the file not scrolled and no # in its address, when the page shows the file again, then the picker tells it no # and no scroll", async () => {
  expect(await toldOnReload()).toEqual([{ spot: "place", hash: "", scrolls: [] }]);
});

test("Given the file shown again, when the page sends back where each part was scrolled, then each part scrolls there", () => {
  fromPage({
    spot: "restore",
    scrolls: [
      { at: [], left: 0, top: 120 },
      { at: [1, 0], left: 0, top: 30 },
    ],
  });
  const section = htmlElement(document.querySelector("section"));
  expect([document.documentElement.scrollTop, section.scrollTop]).toEqual([120, 30]);
});

test("Given a part that lays out after the file loads, when the page sends back its scroll, then the part scrolls there once its content reaches that far", async () => {
  let room = 10;
  const part = partScrolling(() => room);
  fromPage({ spot: "restore", scrolls: [{ at: [1, 2], left: 0, top: 200 }] });
  const first = part.scrollTop;
  room = 500;
  await nextFrame();
  expect([first, part.scrollTop]).toEqual([10, 200]);
});

test("Given a part still laying out as it scrolls back, when the user scrolls the wheel, then it scrolls back no further", async () => {
  let room = 10;
  const part = partScrolling(() => room);
  fromPage({ spot: "restore", scrolls: [{ at: [1, 2], left: 0, top: 200 }] });
  window.dispatchEvent(new WheelEvent("wheel"));
  room = 500;
  await nextFrame();
  expect(part.scrollTop).toBe(10);
});

test.each([
  { when: "at 3 s", after: 3000, top: 200 },
  { when: "just past 3 s", after: 3001, top: 10 },
])(
  "Given a part still laying out as it scrolls back, when its content reaches far enough $when after the page sent its scroll back, then it scrolls to $top",
  async ({ after, top }) => {
    let room = 10;
    const part = partScrolling(() => room);
    const start = performance.now();
    const clock = spyOn(performance, "now").mockReturnValue(start);
    fromPage({ spot: "restore", scrolls: [{ at: [1, 2], left: 0, top: 200 }] });
    clock.mockReturnValue(start + after);
    await nextFrame();
    room = 500;
    await nextFrame();
    clock.mockRestore();
    expect(part.scrollTop).toBe(top);
  },
);

test("Given a part that the file shown again lacks, when the page sends back its scroll, then the page is told it still goes there as the file is shown again", async () => {
  const back = [{ at: [9], left: 0, top: 200 }];
  fromPage({ spot: "restore", scrolls: back });
  expect(await toldOnReload()).toEqual([{ spot: "place", hash: "", scrolls: back }]);
});

test("Given scrolls sent back that aren't a list, when the picker hears them, then no part scrolls", () => {
  fromPage({ spot: "restore", scrolls: { at: [], left: 0, top: 120 } });
  expect(document.documentElement.scrollTop).toBe(0);
});

test("Given a scroll sent back whose distance isn't a number, when the picker hears it, then no part scrolls", () => {
  fromPage({
    spot: "restore",
    scrolls: [
      { at: [], left: 0, top: 120 },
      { at: [1, 0], left: 0, top: "30" },
    ],
  });
  expect(document.documentElement.scrollTop).toBe(0);
});

const WRITTEN =
  '<section data-spot-at="1:1"><h1 data-spot-at="2:3"><em>Deck</em></h1></section><p>plain</p>';

const FromPicker = v.object({ spot: v.literal("texts") });

async function textsToldAfter(act: () => void): Promise<unknown[]> {
  return (await toldAfter(act)).filter((data) => v.is(FromPicker, data));
}

async function toldTranslating(act: () => void): Promise<unknown[]> {
  const toldNow = await textsToldAfter(act);
  fromPage({ spot: "translate", on: false });
  return toldNow;
}

test("Given Translate off, when the page turns it on, then the page is told each text that the frame draws", async () => {
  expect(await toldTranslating(() => fromPage({ spot: "translate", on: true }))).toEqual([
    { spot: "texts", texts: [{ text: "<em>Deck</em>", headingLevel: 1 }, { text: "plain" }] },
  ]);
});

test("Given Translate on, when the page hands translations, then each text shows its translation, and the page is told nothing of the picker's own change", async () => {
  fromPage({ spot: "translate", on: true });
  await delivered();
  const toldNow = await textsToldAfter(() =>
    fromPage({
      spot: "translations",
      translations: [
        { text: "<em>Deck</em>", translation: "<em>Slides</em>" },
        { text: "plain", translation: "Plain" },
      ],
    }),
  );
  const shown = document.body.innerHTML;
  fromPage({ spot: "translate", on: false });
  expect([toldNow, shown]).toEqual([
    [],
    '<section data-spot-at="1:1"><h1 data-spot-at="2:3"><em>Slides</em></h1></section><p>Plain</p>',
  ]);
});

test("Given the frame's texts translated, when the page turns Translate off, then each shows as written", async () => {
  fromPage({ spot: "translate", on: true });
  fromPage({
    spot: "translations",
    translations: [{ text: "plain", translation: "Plain" }],
  });
  await delivered();
  fromPage({ spot: "translate", on: false });
  expect(document.body.innerHTML).toBe(WRITTEN);
});

test("Given a frame whose file changed its words while they were translated, when the page hands the translations of the old words, then each text stays as written", () => {
  fromPage({
    spot: "translations",
    translations: [{ text: "gone", translation: "Gone" }],
  });
  expect(document.body.innerHTML).toBe(WRITTEN);
});

test("Given the frame's texts that no translation has reached yet, when the page turns Translate off, then each stays as written", () => {
  fromPage({ spot: "translate", on: false });
  expect(document.body.innerHTML).toBe(WRITTEN);
});

test("Given Translate on, when the file's script draws a block of words, then the page is told its text alone", async () => {
  fromPage({ spot: "translate", on: true });
  await delivered();
  const drawn = Object.assign(document.createElement("p"), { textContent: "drawn later" });
  expect(await toldTranslating(() => document.body.append(drawn))).toEqual([
    { spot: "texts", texts: [{ text: "drawn later" }] },
  ]);
});

test("Given Translate off, when the file's script draws a block of words, then the page is told nothing", async () => {
  const drawn = Object.assign(document.createElement("p"), { textContent: "drawn later" });
  expect(await toldAfter(() => document.body.append(drawn))).toEqual([]);
});

test("Given a text translated, when the file's script draws it again, then its translation shows, and the page is told nothing", async () => {
  fromPage({ spot: "translate", on: true });
  fromPage({ spot: "translations", translations: [{ text: "plain", translation: "Plain" }] });
  await delivered();
  const toldNow = await textsToldAfter(() => {
    plain().textContent = "plain";
  });
  const shown = plain().textContent;
  fromPage({ spot: "translate", on: false });
  expect([toldNow, shown]).toEqual([[], "Plain"]);
});

test("Given the frame's texts translated, when the page turns Translate on again, as its language changed, then each text shows as written, and the page is told each again", async () => {
  fromPage({ spot: "translate", on: true });
  fromPage({ spot: "translations", translations: [{ text: "plain", translation: "Plain" }] });
  await delivered();
  const toldNow = await textsToldAfter(() => fromPage({ spot: "translate", on: true }));
  const shown = document.body.innerHTML;
  fromPage({ spot: "translate", on: false });
  expect([toldNow, shown]).toEqual([
    [{ spot: "texts", texts: [{ text: "<em>Deck</em>", headingLevel: 1 }, { text: "plain" }] }],
    WRITTEN,
  ]);
});

test("Given a paragraph with a link translated, when the user picks the link with Point, then the page is told the link's own mark first, as on the file as written", async () => {
  document.body.innerHTML =
    '<p data-spot-at="4:1">詳しくは<a href="#more" data-spot-at="5:3">こちら</a></p>';
  fromPage({ spot: "translate", on: true });
  fromPage({
    spot: "translations",
    translations: [
      { text: '詳しくは<a href="#more">こちら</a>', translation: 'More <a href="#more">here</a>' },
    ],
  });
  await delivered();
  fromPage({ spot: "point", on: true });
  const link = htmlElement(document.querySelector("a"));
  const words = link.textContent;
  const toldNow = [...(await toldAfter(() => link.click()))];
  fromPage({ spot: "translate", on: false });
  expect([words, toldNow]).toEqual([
    "here",
    [{ spot: "picked", marks: ["5:3", "4:1"], shown: SHOWN }],
  ]);
});

test("Given a text translated, when the file's script changes its words in place, then the new words show, and the page is told them", async () => {
  fromPage({ spot: "translate", on: true });
  fromPage({ spot: "translations", translations: [{ text: "plain", translation: "Plain" }] });
  await delivered();
  const toldNow = await textsToldAfter(() => {
    textOf("p").data = "changed";
  });
  const shownNow = plain().textContent;
  fromPage({ spot: "translate", on: false });
  expect([toldNow, shownNow]).toEqual([
    [{ spot: "texts", texts: [{ text: "changed" }] }],
    "changed",
  ]);
});

type Box = [left: number, top: number, width: number, height: number];

function lay(element: Element, ...box: Box): void {
  element.getBoundingClientRect = () => new DOMRect(...box);
}

function giveRoomToScroll(element: Element, down: number): void {
  Object.defineProperty(element, "clientHeight", { value: 200, configurable: true });
  Object.defineProperty(element, "scrollHeight", { value: 200 + down, configurable: true });
}

function showPage(inner = '<h1 data-spot-at="2:3">Deck</h1><p data-spot-at="3:3">plain</p>'): void {
  document.body.innerHTML = inner;
}

const found = (selector: string) => htmlElement(document.querySelector(selector));
const heading = () => found("h1");

const marksDrawn = () =>
  [...document.querySelectorAll("spot-mark")].map((mark) => {
    const { left, top, width, height } = htmlElement(mark).style;
    return [left, top, width, height].map((length) => Number.parseFloat(length));
  });

const Showing = v.object({ spot: v.literal("showing"), marks: v.array(v.string()) });

async function framesDrawn(count = 2): Promise<void> {
  for (let frame = 0; frame < count; frame += 1) await nextFrame();
}

async function showingToldAfter(act: () => void): Promise<string[][]> {
  window.addEventListener("message", tell);
  told = [];
  act();
  await framesDrawn();
  await delivered();
  window.removeEventListener("message", tell);
  return told.filter((data) => v.is(Showing, data)).map((data) => v.parse(Showing, data).marks);
}

const mark = (marks: string[], source = SHOWN) =>
  showingToldAfter(() => fromPage({ spot: "marks", marks, source }));

test("Given elements to mark, when the page sends their marks with the source shown, then a mark lies over each, and the page is told that they show", async () => {
  showPage();
  lay(heading(), 8, 10, 300, 40);
  lay(plain(), 8, 60, 300, 20);
  const showing = await mark(["2:3", "3:3"]);
  expect({ showing, drawn: marksDrawn() }).toEqual({
    showing: [["2:3", "3:3"]],
    drawn: [
      [8, 10, 300, 40],
      [8, 60, 300, 20],
    ],
  });
});

test("Given a mark drawn, when it's looked at, then it takes no room and no clicks, and lies under Point's light", async () => {
  showPage();
  lay(heading(), 8, 10, 300, 40);
  await mark(["2:3"]);
  const { position, pointerEvents, zIndex } = found("spot-mark").style;
  fromPage({ spot: "point", on: true });
  heading().dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
  expect([position, pointerEvents, Number(zIndex) < Number(light().style.zIndex)]).toEqual([
    "fixed",
    "none",
    true,
  ]);
});

test("Given a source whose lines differ from those shown, when the page sends marks, then none is drawn, and the page is told that none shows", async () => {
  showPage();
  lay(heading(), 8, 10, 300, 40);
  const showing = await mark(["2:3"], `<!-- newer -->\n${SHOWN}`);
  expect({ showing, drawn: marksDrawn() }).toEqual({ showing: [[]], drawn: [] });
});

test("Given a source whose lines end with a carriage return where those shown don't, when the page sends marks, then they're drawn", async () => {
  showPage();
  lay(heading(), 8, 10, 300, 40);
  expect(await mark(["2:3"], SHOWN.replaceAll("\n", "\r\n"))).toEqual([["2:3"]]);
});

test("Given a mark that no element of the frame has, when the page sends it, then the page is told that none shows", async () => {
  showPage();
  expect(await mark(["9:9"])).toEqual([[]]);
});

test("Given a marked element, when it moves, as a scroll or a new layout moves it, then its mark moves with it, and the page is told nothing", async () => {
  showPage();
  lay(heading(), 8, 10, 300, 40);
  await mark(["2:3"]);
  const showing = await showingToldAfter(() => lay(heading(), 8, 5, 200, 40));
  expect({ showing, drawn: marksDrawn() }).toEqual({ showing: [], drawn: [[8, 5, 200, 40]] });
});

test("Given a marked element that reaches to or past the window's edges, as a new slide does, when it's marked, then its mark's outline lies inside the window", async () => {
  showPage();
  lay(heading(), 0, -40, window.innerWidth, window.innerHeight + 80);
  await mark(["2:3"]);
  expect(marksDrawn()).toEqual([[2, 2, window.innerWidth - 4, window.innerHeight - 4]]);
});

test("Given a marked element hidden, when it comes to show, as on a slide turned to, then its mark is drawn, and the page is told that it shows", async () => {
  showPage('<h1 data-spot-at="2:3" style="display: none">Deck</h1>');
  lay(heading(), 8, 10, 300, 40);
  await mark(["2:3"]);
  const showing = await showingToldAfter(() => {
    heading().style.display = "block";
  });
  expect({ showing, drawn: marksDrawn() }).toEqual({
    showing: [["2:3"]],
    drawn: [[8, 10, 300, 40]],
  });
});

test("Given a marked element shown, when it's hidden, as a slide turned from is, then its mark goes, and the page is told that none shows", async () => {
  showPage();
  lay(heading(), 8, 10, 300, 40);
  await mark(["2:3"]);
  const showing = await showingToldAfter(() => {
    heading().style.display = "none";
  });
  expect({ showing, drawn: marksDrawn() }).toEqual({ showing: [[]], drawn: [] });
});

test.each<[string, string, Box]>([
  ["isn't visible", "visibility: hidden", [8, 10, 300, 40]],
  ["is transparent", "opacity: 0", [8, 10, 300, 40]],
  ["is drawn with no width", "", [8, 10, 0, 40]],
  ["is drawn with no height", "", [8, 10, 300, 0]],
])(
  "Given a marked element that %s, when the page sends its mark, then none is drawn, and the page is told that none shows",
  async (_, style, box) => {
    showPage(`<h1 data-spot-at="2:3" style="${style}">Deck</h1>`);
    lay(heading(), ...box);
    const showing = await mark(["2:3"]);
    expect({ showing, drawn: marksDrawn() }).toEqual({ showing: [[]], drawn: [] });
  },
);

test("Given marks drawn, when the page sends no marks, then each goes, and the page is told that none shows", async () => {
  showPage();
  lay(heading(), 8, 10, 300, 40);
  await mark(["2:3"]);
  const showing = await mark([]);
  expect({ showing, drawn: marksDrawn() }).toEqual({ showing: [[]], drawn: [] });
});

test("Given a mark drawn, when the file's script takes it out of the document, then it's put back", async () => {
  showPage();
  lay(heading(), 8, 10, 300, 40);
  await mark(["2:3"]);
  found("spot-mark").remove();
  await framesDrawn();
  expect(marksDrawn()).toEqual([[8, 10, 300, 40]]);
});

const SCROLLING = "overflow-x: auto; overflow-y: auto";

function showInScrollingPart(style = "", partStyle = SCROLLING): void {
  showPage(
    `<div style="${partStyle}"><section><h1 data-spot-at="2:3" style="${style}">Deck</h1></section></div>`,
  );
  lay(found("div"), 0, 100, 400, 200);
  lay(found("section"), 0, 0, 400, 900);
  giveRoomToScroll(found("div"), 700);
}

test("Given a marked element partly scrolled out of a part that scrolls, when it's marked, then the mark covers only what shows of it", async () => {
  showInScrollingPart();
  lay(heading(), 8, 80, 300, 40);
  await mark(["2:3"]);
  expect(marksDrawn()).toEqual([[8, 100, 300, 20]]);
});

test("Given a marked element wholly scrolled out of a part that scrolls, when it's marked, then no mark is drawn, and the page is told that it shows", async () => {
  showInScrollingPart();
  lay(heading(), 8, 500, 300, 40);
  const showing = await mark(["2:3"]);
  expect({ showing, drawn: marksDrawn() }).toEqual({ showing: [["2:3"]], drawn: [] });
});

test.each([
  ["fixed to the window", "position: fixed", SCROLLING],
  [
    "placed past a part that doesn't hold it",
    "position: absolute",
    `position: static; ${SCROLLING}`,
  ],
])(
  "Given a marked element %s outside a part that scrolls, when it's marked, then the mark covers it whole",
  async (_, style, partStyle) => {
    showInScrollingPart(style, partStyle);
    found("section").style.position = "static";
    lay(heading(), 8, 500, 300, 40);
    await mark(["2:3"]);
    expect(marksDrawn()).toEqual([[8, 500, 300, 40]]);
  },
);

async function reveal(revealed: string): Promise<void> {
  fromPage({ spot: "reveal", mark: revealed });
  await framesDrawn();
}

async function showMarked(box: Box, inner?: string) {
  showPage(inner);
  lay(heading(), ...box);
  await mark(["2:3"]);
  giveRoomToScroll(document.documentElement, 5000);
  return spyOn(document.documentElement, "scrollBy").mockClear();
}

const downBy = (top: number) => [[{ left: 0, top, behavior: "instant" }]];
const FROM_2000_TO_THE_MIDDLE = 2020 - window.innerHeight / 2;

test("Given a marked element outside the window, when the page goes to its mark, then it's scrolled to the middle", async () => {
  const scrolled = await showMarked([8, 2000, 300, 40]);
  await reveal("2:3");
  expect<unknown>(scrolled.mock.calls).toEqual(downBy(FROM_2000_TO_THE_MIDDLE));
});

test("Given a marked element whole in the window, when the page goes to its mark, then the page stays", async () => {
  const scrolled = await showMarked([8, 10, 300, 40]);
  await reveal("2:3");
  expect(scrolled.mock.calls).toEqual([]);
});

test("Given a marked element scrolled out of a part that scrolls, within the window, when the page goes to its mark, then it's scrolled to", async () => {
  showInScrollingPart();
  lay(heading(), 8, 500, 300, 40);
  await mark(["2:3"]);
  const scrolled = spyOn(found("div"), "scrollBy");
  await reveal("2:3");
  expect<unknown>(scrolled.mock.calls).toEqual(downBy(320));
});

test("Given a marked element scrolled out of a part that fills the window, as a deck that scrolls from slide to slide has, when the page goes to its mark, then it's scrolled to", async () => {
  showInScrollingPart();
  lay(found("div"), 0, 0, window.innerWidth, window.innerHeight);
  lay(heading(), 8, 2000, 300, 40);
  await mark(["2:3"]);
  const scrolled = spyOn(found("div"), "scrollBy");
  await reveal("2:3");
  expect<unknown>(scrolled.mock.calls).toEqual(downBy(FROM_2000_TO_THE_MIDDLE));
});

test.each([
  ["a part", "overflow-x: hidden; overflow-y: hidden", ""],
  ["the window", "", "overflow-x: hidden; overflow-y: hidden"],
])(
  "Given a marked element on a slide moved out of %s that the user can't scroll, when the page goes to its mark, then nothing scrolls, and the page is told that it doesn't show",
  async (_, partStyle, bodyStyle) => {
    document.body.style.cssText = bodyStyle;
    showInScrollingPart("", partStyle);
    lay(heading(), window.innerWidth, 120, 300, 40);
    const showing = await mark(["2:3"]);
    const scrolled = [
      spyOn(found("div"), "scrollBy"),
      spyOn(document.documentElement, "scrollBy").mockClear(),
    ];
    await reveal("2:3");
    document.body.style.cssText = "";
    expect([showing, ...scrolled.map(({ mock }) => mock.calls)]).toEqual([[[]], [], []]);
  },
);

test("Given a marked element off to the side in a part that scrolls only across, as a deck that turns its slides sideways has, when the page goes to its mark, then the part scrolls across to it", async () => {
  showInScrollingPart("", "overflow-x: auto; overflow-y: hidden");
  Object.defineProperty(found("div"), "clientWidth", { value: 400 });
  Object.defineProperty(found("div"), "scrollWidth", { value: 4000 });
  lay(heading(), 2000, 120, 300, 40);
  await mark(["2:3"]);
  const scrolled = spyOn(found("div"), "scrollBy");
  await reveal("2:3");
  expect<unknown>(scrolled.mock.calls).toEqual([[{ left: 1950, top: 0, behavior: "instant" }]]);
});

test("Given a marked element taller than a part that scrolls, below the window, when the page goes to its mark, then the part scrolls to the element's start, and the window brings the part to its middle", async () => {
  showInScrollingPart();
  lay(found("div"), 0, 1000, 400, 200);
  lay(heading(), 8, 1300, 300, 600);
  await mark(["2:3"]);
  giveRoomToScroll(document.documentElement, 5000);
  const scrolled = [
    spyOn(found("div"), "scrollBy"),
    spyOn(document.documentElement, "scrollBy").mockClear(),
  ];
  await reveal("2:3");
  expect<unknown>(scrolled.map(({ mock }) => mock.calls)).toEqual([
    downBy(300),
    downBy(1100 - window.innerHeight / 2),
  ]);
});

function showInScrollingBody(inner?: string): void {
  document.documentElement.style.cssText = "overflow-x: hidden; overflow-y: hidden";
  document.body.style.cssText = SCROLLING;
  showPage(inner);
  lay(document.body, 0, 0, window.innerWidth, window.innerHeight);
  giveRoomToScroll(document.body, 5000);
}

test("Given a marked element scrolled out of a body that scrolls under a root that holds the window still, when the page goes to its mark, then the body scrolls to it, and the window stays", async () => {
  showInScrollingBody();
  giveRoomToScroll(document.documentElement, 5000);
  lay(heading(), 8, 2000, 300, 40);
  await mark(["2:3"]);
  const scrolled = [
    spyOn(document.body, "scrollBy").mockClear(),
    spyOn(document.documentElement, "scrollBy").mockClear(),
  ];
  await reveal("2:3");
  expect<unknown>(scrolled.map(({ mock }) => mock.calls)).toEqual([
    downBy(FROM_2000_TO_THE_MIDDLE),
    [],
  ]);
});

test("Given an element that the page sent no mark for, when the page goes to it, then the page stays", async () => {
  const scrolled = await showMarked([8, 2000, 300, 40]);
  await mark(["3:3"]);
  await reveal("2:3");
  expect(scrolled.mock.calls).toEqual([]);
});

test("Given a file still scrolling back, when the page goes to a mark, then it scrolls back no further", async () => {
  let room = 10;
  showPage();
  const part = partScrolling(() => room);
  lay(heading(), 8, 2000, 300, 40);
  await mark(["2:3"]);
  fromPage({ spot: "restore", scrolls: [{ at: [1, 2], left: 0, top: 200 }] });
  await reveal("2:3");
  room = 500;
  await framesDrawn();
  expect(part.scrollTop).toBe(10);
});

const SLIDE =
  '<section id="themes"><h1 data-spot-at="2:3" style="display: none">Deck</h1></section>';

function turnSlide(): void {
  heading().style.display = "block";
}

test("Given a marked element that doesn't show, under an element with an id, when the page goes to its mark, then the frame goes to that id, as a link does, and scrolls to the element once it shows and rests", async () => {
  const scrolled = await showMarked([8, 2000, 300, 40], SLIDE);
  await reveal("2:3");
  const { hash } = location;
  turnSlide();
  await framesDrawn(3);
  expect<unknown[]>([hash, scrolled.mock.calls]).toEqual([
    "#themes",
    downBy(FROM_2000_TO_THE_MIDDLE),
  ]);
});

test("Given a marked element that doesn't show and has an id of its own on a slide with an id, when its own id brings nothing out within 1 s, then the frame goes to the slide's id", async () => {
  await showMarked([8, 10, 300, 40], SLIDE.replace("<h1", '<h1 id="price"'));
  const start = performance.now();
  const clock = spyOn(performance, "now").mockReturnValue(start);
  await reveal("2:3");
  const first = location.hash;
  clock.mockReturnValue(start + 1001);
  await framesDrawn();
  clock.mockRestore();
  expect([first, location.hash]).toEqual(["#price", "#themes"]);
});

test("Given a marked element that doesn't show, on a slide in a part that the user can't scroll, when the frame goes to the slide's id, then the part is kept where it was", async () => {
  showPage(`<div style="overflow-x: hidden; overflow-y: hidden">${SLIDE}</div>`);
  await mark(["2:3"]);
  found("div").scrollTop = 40;
  const kept = spyOn(found("div"), "scrollTo");
  await reveal("2:3");
  expect<unknown>(kept.mock.calls).toEqual([[{ left: 0, top: 40, behavior: "instant" }]]);
});

test("Given a marked element that doesn't show, on a slide in a file that names no scrolling element, under a root that holds the window still, when the frame goes to the slide's id, then the window is kept where it was", async () => {
  Object.defineProperty(document, "scrollingElement", { value: null, configurable: true });
  showInScrollingBody(SLIDE);
  await mark(["2:3"]);
  document.documentElement.scrollTop = 40;
  const kept = spyOn(document.documentElement, "scrollTo").mockClear();
  await reveal("2:3");
  expect<unknown[]>([location.hash, kept.mock.calls]).toEqual([
    "#themes",
    [[{ left: 0, top: 40, behavior: "instant" }]],
  ]);
});

test("Given a slide that's still moving into view, when its marked element shows, then it isn't scrolled to until it rests", async () => {
  const scrolled = await showMarked([900, 2000, 300, 40], SLIDE);
  await reveal("2:3");
  let left = 900;
  heading().getBoundingClientRect = () => new DOMRect((left -= 10), 2000, 300, 40);
  turnSlide();
  await framesDrawn(4);
  expect(scrolled.mock.calls).toEqual([]);
});

test.each([
  ["the user turns the wheel", () => window.dispatchEvent(new WheelEvent("wheel")), 0],
  ["3 s pass", () => {}, 3001],
])(
  "Given the frame waiting for a marked element to show, when %s before it does, then it isn't scrolled to",
  async (_, act, later) => {
    const scrolled = await showMarked([8, 2000, 300, 40], SLIDE);
    const start = performance.now();
    const clock = spyOn(performance, "now").mockReturnValue(start);
    await reveal("2:3");
    act();
    clock.mockReturnValue(start + later);
    turnSlide();
    await framesDrawn(3);
    clock.mockRestore();
    expect(scrolled.mock.calls).toEqual([]);
  },
);

test("Given a marked element that doesn't show, with no id around it, when the page goes to its mark, then the address stays", async () => {
  await showMarked([8, 10, 300, 40], '<h1 data-spot-at="2:3" style="display: none">Deck</h1>');
  location.hash = "#/3";
  await reveal("2:3");
  expect(location.hash).toBe("#/3");
});
