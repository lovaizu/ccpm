import { settle } from "../browser";
import { inEnglish } from "../english";
import { afterEach, beforeAll, expect, test } from "bun:test";
import { createComponent, render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import Formula from "../../../../src/elements/Formula";

// The page is a document with a doctype, which the DOM Standard puts in no-quirks mode
// (https://dom.spec.whatwg.org/#dom-document-compatmode), and KaTeX typesets in that mode alone.
// happy-dom gives no compatMode, so the case puts the standard's back.
beforeAll(async () => {
  Object.defineProperty(document, "compatMode", { value: "CSS1Compat", configurable: true });
  // Fetched before the cases, as its first fetch takes longer than a case waits for a formula.
  await import("katex");
});

let dispose: (() => void) | undefined;
afterEach(() => {
  dispose?.();
  document.body.replaceChildren();
});

async function show(tex: () => string, block: boolean): Promise<HTMLElement> {
  const shown = document.createElement("div");
  document.body.append(shown);
  dispose = render(
    inEnglish(() =>
      createComponent(Formula, {
        get tex() {
          return tex();
        },
        block,
      }),
    ),
    shown,
  );
  flush();
  await settle();
  flush();
  return shown;
}

test("Given a formula in a line, when it shows, then KaTeX's formula shows in place of its TeX", async () => {
  const shown = await show(() => "x^2", false);
  expect([
    shown.querySelector(".katex") !== null,
    shown.querySelector(".katex-display"),
    shown.querySelector("code"),
  ]).toEqual([true, null, null]);
});

test("Given a formula of its own block, when it shows, then KaTeX's formula shows as a block that scrolls across", async () => {
  const shown = await show(() => "x^2", true);
  const formula = shown.querySelector(".katex-display")?.parentElement;
  expect(formula?.className).toBe("block overflow-x-auto");
});

test("Given TeX that KaTeX can't read, when it shows, then the page says why beside the TeX as written", async () => {
  const shown = await show(() => "\\frac{", false);
  const why = shown.querySelector(".text-danger")?.textContent ?? "";
  expect([
    shown.querySelector(".katex"),
    why.startsWith("Can't render this formula: KaTeX parse error:"),
    shown.querySelector("code")?.textContent,
  ]).toEqual([null, true, " \\frac{"]);
});

test("Given a formula shown, when its TeX changes, then the new formula shows in its place", async () => {
  const [tex, setTex] = createSignal("x^2");
  const shown = await show(tex, false);
  setTex("y^3");
  flush();
  await settle();
  flush();
  const annotations = [...shown.querySelectorAll("annotation")].map((each) => each.textContent);
  expect(annotations).toEqual(["y^3"]);
});
