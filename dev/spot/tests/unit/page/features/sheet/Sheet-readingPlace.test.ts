import { markChanged, open, setLanguage } from "../../rig";
import { settle } from "../../browser";
import { afterEach, beforeEach, expect, spyOn, test } from "bun:test";
import { flush } from "solid-js";
import { after, answerEach, mountRoute } from "../../mount";
import { observing, Observer } from "../../resizing";

const LINE_PX = 20;
let abovePx = 0;

function layOut(this: Element): DOMRect {
  const line = Number(this.getAttribute("data-line") ?? Number.NaN);
  const root = this.getRootNode();
  const host = root instanceof ShadowRoot ? root.host : this;
  const scrolledPx = host.closest("[data-scrolls]")?.scrollTop ?? 0;
  if (line === 0) return new DOMRect(0, 0, 100, 2 * LINE_PX);
  const topPx = Number.isNaN(line) ? 0 : abovePx + line * LINE_PX;
  return new DOMRect(0, topPx - scrolledPx, 100, LINE_PX);
}

const observerBefore = globalThis.ResizeObserver;
let laidOut: { mockRestore: () => void };
beforeEach(() => {
  abovePx = 0;
  observing.clear();
  globalThis.ResizeObserver = Observer;
  laidOut = spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(layOut);
});
afterEach(() => {
  globalThis.ResizeObserver = observerBefore;
  laidOut.mockRestore();
});

const WORDS = Array.from({ length: 30 }, (_, index) => `line ${index + 1}`);
const MORE = ["added 1", "added 2", "added 3", ...WORDS];

const diffOf = (lines: string[]) => ({
  diff: `diff --git a/a.txt b/a.txt\n--- a/a.txt\n+++ b/a.txt\n@@ -0,0 +1,${lines.length} @@\n${lines.map((line) => `+${line}\n`).join("")}`,
  sides: { old: "", new: `${lines.join("\n")}\n` },
});

async function show(path: string, mode: "local" | "pr", answers: unknown[]): Promise<HTMLElement> {
  setLanguage("en");
  open();
  const at = mode === "pr" ? "&mode=pr" : "";
  const { shown } = await mountRoute(`/?path=${path}${at}`);
  await answerEach(answers);
  return shown;
}

function scrollTo(shown: HTMLElement, px: number): HTMLElement {
  const scroller = shown.querySelector<HTMLElement>("[data-scrolls]") ?? shown;
  scroller.scrollTop = px;
  scroller.dispatchEvent(new Event("scroll"));
  return scroller;
}

async function change(path: string, answers: unknown[]): Promise<void> {
  await after(() => markChanged(path));
  await answerEach(answers);
}

test("Given a file's lines scrolled down, when a change adds lines above, then the page scrolls by as much as the line read moved", async () => {
  const shown = await show("a.txt", "local", [{ lines: WORDS }]);
  const scroller = scrollTo(shown, 100);
  await change("a.txt", [{ lines: MORE }]);
  expect(scroller.scrollTop).toBe(160);
});

test("Given a file that changed, when what's above the line read grows later, then the page scrolls by as much again", async () => {
  const shown = await show("a.txt", "local", [{ lines: WORDS }]);
  const scroller = scrollTo(shown, 100);
  await change("a.txt", [{ lines: MORE }]);
  abovePx = 300;
  for (const tell of observing) tell();
  flush();
  await settle();
  expect(scroller.scrollTop).toBe(460);
});

test("Given a diff's lines scrolled down, when a change adds lines above, then the page scrolls by as much as the line read moved", async () => {
  const shown = await show("a.txt", "pr", [{ base: "abc123", paths: ["a.txt"] }, diffOf(WORDS)]);
  const scroller = scrollTo(shown, 100);
  await change("a.txt", [diffOf(MORE), { base: "abc123", paths: ["a.txt"] }]);
  expect(scroller.scrollTop).toBe(160);
});
