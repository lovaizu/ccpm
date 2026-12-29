import "../../browser";
import { expect, test } from "bun:test";
import { createRoot, flush } from "solid-js";
import { useStillPageWhileWriting } from "../../../../../src/features/feedback/pageMoves";

const WINDOW_PX = 600;

const nextFrame = () => new Promise((drawn) => requestAnimationFrame(drawn));

function fieldAt(topPx: number, { scrolls = true } = {}) {
  const scroller = document.createElement("div");
  if (scrolls) scroller.dataset.scrolls = "";
  scroller.getBoundingClientRect = () => new DOMRect(0, 0, 100, WINDOW_PX);
  const field = scroller.appendChild(document.createElement("textarea"));
  let heightPx = 80;
  scroller.scrollTop = 100;
  field.getBoundingClientRect = () =>
    new DOMRect(0, topPx + 100 - scroller.scrollTop, 100, heightPx);
  const dispose = createRoot((done) => {
    useStillPageWhileWriting(() => field);
    return done;
  });
  flush();
  const write = (grownPx: number) => {
    field.dispatchEvent(new Event("beforeinput"));
    heightPx += grownPx;
    scroller.scrollTop = 300;
  };
  const paste = async () => {
    write(200);
    await nextFrame();
    return scroller.scrollTop;
  };
  const typeAndScroll = async () => {
    write(0);
    await nextFrame();
    return scroller.scrollTop;
  };
  return { paste, typeAndScroll, write, scroller, dispose };
}

test("Given a field in the window, when the browser scrolls the page to a caret that a paste took down, then the page goes back", async () => {
  expect(await fieldAt(500).paste()).toBe(100);
});

test.each([-10, 550])(
  "Given a field that doesn't show whole, at %p, when the browser scrolls the page to its caret, then the page stays there",
  async (topPx) => {
    expect(await fieldAt(topPx).paste()).toBe(300);
  },
);

test("Given a field whose form closed, when the page scrolls, then nothing takes it back", async () => {
  const { paste, dispose } = fieldAt(500);
  dispose();
  flush();
  expect(await paste()).toBe(300);
});

test("Given a field on a page that doesn't scroll file and lane together, when the user writes, then nothing is put back", async () => {
  expect(await fieldAt(500, { scrolls: false }).paste()).toBe(300);
});

test("Given a field in the window, when the user writes and scrolls at once, then the page stays where they scrolled it", async () => {
  expect(await fieldAt(500).typeAndScroll()).toBe(300);
});

test("Given a paste, when the form closes before the page is drawn again, then nothing takes the page back", async () => {
  const { write, scroller, dispose } = fieldAt(500);
  write(200);
  dispose();
  flush();
  await nextFrame();
  expect(scroller.scrollTop).toBe(300);
});
