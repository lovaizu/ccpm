import { asked, commandIdAt, reply, settle } from "../../browser";
import { expect, test } from "bun:test";
import { createComponent } from "@solidjs/web";
import { flush } from "solid-js";
import DiffView from "../../../../../src/features/diff/DiffView";
import { setLanguage } from "../../../../../src/i18n/language";
import { open, settle as settleResult } from "../../../../../src/state/commands";
import { markChanged } from "../../../../../src/state/files";
import { mount } from "../../mount";

async function after(act: () => void): Promise<void> {
  act();
  flush();
  await settle();
  flush();
}

test("Given the diff of a text file in Japanese, when the page shows it, then it shows the diff's lines with no toggle of translation, and none goes to be translated", async () => {
  setLanguage("en");
  open();
  markChanged("logs/run.log");
  reply("POST /api/commands, tree", "POST /api/commands, tree");
  const page = await mount(() =>
    createComponent(DiffView, { path: "logs/run.log", onClose: () => {} }),
  );
  settleResult(commandIdAt(0), { base: "abc123", paths: ["logs/run.log"] });
  await after(() => {});
  settleResult(commandIdAt(1), {
    diff: "diff --git a/logs/run.log b/logs/run.log\n--- a/logs/run.log\n+++ b/logs/run.log\n@@ -1 +1,2 @@\n 一行目と\n+二行目です。\n",
    sides: { old: "一行目と\n", new: "一行目と\n二行目です。\n" },
  });
  await after(() => {});
  const diff = page.querySelector("diffs-container")?.shadowRoot;
  expect([
    [...(diff?.querySelectorAll("[data-content] > [data-line]") ?? [])].map(
      (each) => each.textContent,
    ),
    page.querySelector('[data-slot="toggle"]'),
    asked.map((each) => JSON.parse(each.body ?? "{}").command),
  ]).toEqual([["一行目と", "二行目です。"], null, ["pr", "diff"]]);
});
