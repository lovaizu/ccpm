// The picker runs in a browser, in the frame of an HTML file, so its tests run it in happy-dom's
// window, whose parent, the page, is the window itself.
import { afterEach, beforeEach, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

// The picker, which holds no module's exports, as it runs in the frame by no module.
const PICKER = "../../../../../plugins/spot/server/picker";

// The source of the file that the frame shows, which the server puts in the picker's element.
const SHOWN = '<section>\n  <h1><em>Deck</em></h1>\n</section>\n<p title="a &amp; b">plain</p>\n';

GlobalRegistrator.register({ url: "http://127.0.0.1:7612/html/key/deck.html" });
const pickerElement = document.createElement("script");
pickerElement.setAttribute("data-spot-shown", SHOWN);
document.head.append(pickerElement);
await import(PICKER);

// What the file's own handlers heard, and what the picker told the page.
let heard: string[];
let told: unknown[];
const hear = (event: Event) => heard.push(event.type);
const tell = (event: MessageEvent) => told.push(event.data);

beforeEach(() => {
  heard = [];
  told = [];
  document.body.innerHTML =
    '<section data-spot-at="1:1"><h1 data-spot-at="2:3"><em>Deck</em></h1></section><p>plain</p>';
  for (const type of ["click", "pointerdown", "keydown"]) document.addEventListener(type, hear);
});

// Each test ends once the browser has delivered what the picker told the page.
afterEach(async () => {
  await delivered();
  for (const type of ["click", "pointerdown", "keydown"]) document.removeEventListener(type, hear);
  window.removeEventListener("message", tell);
  fromPage({ spot: "point", on: false });
});

// A message from the page, as the browser delivers it, from the frame's parent unless `source`
// says otherwise.
function fromPage(data: unknown, source: Window | null = window): void {
  window.dispatchEvent(new MessageEvent("message", { data, source }));
}

// Waits until the browser delivers what the picker told the page, which it does after the event.
function delivered(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 10));
}

// What the picker tells the page as `act` runs.
async function toldAfter(act: () => void): Promise<unknown[]> {
  window.addEventListener("message", tell);
  act();
  await delivered();
  return told;
}

const em = () => document.querySelector("em") as HTMLElement;
const plain = () => document.querySelector("p") as HTMLElement;
const light = () => document.documentElement.lastElementChild as HTMLElement;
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
