// How a test of the way the page shows a file mounts what it shows, and takes it off once the test
// ends, with where the user stands and what the browser keeps for the page as they were; and how
// it chooses a view in the file's header, as the user does.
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

/**
 * Mounts what `view` gives on the page, and gives the element that it shows in, once the page has
 * settled. It goes once the test ends.
 */
export async function mount(view: () => JSX.Element): Promise<HTMLElement> {
  const shown = document.createElement("div");
  page = shown;
  document.body.append(shown);
  dispose = render(view, shown);
  flush();
  await settle();
  return shown;
}

/** Chooses the view `name` in the header of the file that `shown` shows. */
export function choose(shown: HTMLElement | undefined, name: "Source" | "Rendered"): void {
  const option = [...(shown?.querySelectorAll<HTMLElement>('[role="radio"]') ?? [])].find(
    (each) => each.textContent === name,
  );
  option?.click();
}
