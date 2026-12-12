// Each case starts from the page, the view, and what the browser keeps as no other case left them.
import { settle } from "../../browser";
import { afterEach } from "bun:test";
import { type JSX, render } from "@solidjs/web";
import { flush } from "solid-js";
import { keepView } from "../../../../../src/state/view";

let page: HTMLElement | undefined;
let dispose: (() => void) | undefined;
afterEach(() => {
  dispose?.();
  dispose = undefined;
  page?.remove();
  page = undefined;
  keepView({ open: undefined, rendered: undefined });
  flush();
  localStorage.clear();
});

export async function mount(view: () => JSX.Element): Promise<HTMLElement> {
  const shown = document.createElement("div");
  page = shown;
  document.body.append(shown);
  dispose = render(view, shown);
  flush();
  await settle();
  return shown;
}

export function choose(shown: HTMLElement | undefined, name: "Source" | "Rendered"): void {
  const option = [...(shown?.querySelectorAll<HTMLElement>('[role="radio"]') ?? [])].find(
    (each) => each.textContent === name,
  );
  option?.click();
}
