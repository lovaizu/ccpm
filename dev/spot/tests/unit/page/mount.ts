// Each case starts from the page and what the browser keeps as no other case left them.
import { answerRead, settle } from "./browser";
import { app, WithPage } from "./rig";
import { afterEach } from "bun:test";
import { createRouter, memoryHistory } from "@solidjs/router";
import { createComponent, type JSX, render } from "@solidjs/web";
import { flush } from "solid-js";
import { LanguageContext } from "../../../src/i18n/words";
import FilePage from "../../../src/routes/index";

let page: HTMLElement | undefined;
let dispose: (() => void) | undefined;
afterEach(() => {
  dispose?.();
  dispose = undefined;
  page?.remove();
  page = undefined;
  flush();
  localStorage.clear();
});

export async function mount(view: () => JSX.Element): Promise<HTMLElement> {
  const shown = document.createElement("div");
  page = shown;
  document.body.append(shown);
  const { language } = app;
  dispose = render(
    () =>
      createComponent(LanguageContext, {
        value: language,
        get children() {
          return view();
        },
      }),
    shown,
  );
  flush();
  await settle();
  return shown;
}

/** The page's route at `address`, inside what Page hands it. */
export async function mountRoute(
  address: string,
  view: () => JSX.Element = () => createComponent(FilePage, {}),
): Promise<{ shown: HTMLElement; history: ReturnType<typeof memoryHistory> }> {
  const history = memoryHistory(address);
  const Router = createRouter({
    routes: [{ path: "/", component: () => createComponent(WithPage, { view }) }],
    history,
  });
  return { shown: await mount(() => createComponent(Router, {})), history };
}

export function choose(shown: HTMLElement | undefined, name: "Source" | "Rendered"): void {
  const option = [...(shown?.querySelectorAll<HTMLElement>('[role="radio"]') ?? [])].find(
    (each) => each.textContent === name,
  );
  option?.click();
}

export function toggleNamed(
  shown: HTMLElement | undefined,
  name: "Translate" | "Point",
): HTMLElement | null {
  const toggles = [...(shown?.querySelectorAll<HTMLElement>('[data-slot="toggle"]') ?? [])];
  return toggles.find((each) => each.textContent === name) ?? null;
}

export async function after(act: () => void): Promise<void> {
  act();
  flush();
  await settle();
  flush();
}

// Each answer comes once the one before it has, as a diff waits for the pull request's base.
export async function answerEach(answers: unknown[]): Promise<void> {
  for (const answer of answers) {
    answerRead(answer);
    await after(() => {});
  }
}
