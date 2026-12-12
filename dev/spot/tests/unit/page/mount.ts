// How a case shows a part of the page and waits for what it draws, each case starting from the page,
// the view, and what the browser keeps as no other case left them.
import { commandIdAt, settle } from "./browser";
import { afterEach } from "bun:test";
import { type JSX, render } from "@solidjs/web";
import { flush } from "solid-js";
import { settle as settleResult } from "../../../src/state/commands";
import { keepView } from "../../../src/state/view";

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

export async function after(act: () => void): Promise<void> {
  act();
  flush();
  await settle();
  flush();
}

// Each result comes once the command before it has, as a diff waits for the pull request's base.
export async function settleEach(results: unknown[]): Promise<void> {
  for (const result of results) {
    settleResult(commandIdAt(-1), result);
    await after(() => {});
  }
}
