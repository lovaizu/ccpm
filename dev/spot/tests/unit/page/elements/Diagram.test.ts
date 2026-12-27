import { inEnglish } from "../english";
import { settle } from "../browser";
import { afterEach, beforeAll, expect, test } from "bun:test";
import { createComponent, render } from "@solidjs/web";
import { flush } from "solid-js";
import Diagram from "../../../../src/elements/Diagram";

// Fetched before the case, as its first fetch takes longer than a case waits for a diagram.
beforeAll(async () => {
  await import("mermaid");
});

let dispose: (() => void) | undefined;
afterEach(() => {
  dispose?.();
  document.body.replaceChildren();
});

async function show(source: string): Promise<HTMLElement> {
  const shown = document.createElement("div");
  document.body.append(shown);
  dispose = render(
    inEnglish(() => createComponent(Diagram, { source, label: "A flow" })),
    shown,
  );
  flush();
  await settle();
  flush();
  return shown;
}

test("Given a diagram that Mermaid can't draw, when it shows, then the page says so, with Mermaid's reason and the source as written", async () => {
  const shown = await show("graph TD\n  A -->\n");
  const [said, reason, source] = [...shown.querySelectorAll("p, pre")].map(
    (each) => each.textContent,
  );
  expect([shown.querySelector("img"), said, reason !== "", source]).toEqual([
    null,
    "Can't draw this Mermaid diagram:",
    true,
    "graph TD\n  A -->\n",
  ]);
});
