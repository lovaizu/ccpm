import { notices } from "../../browser";
import { expect, test } from "bun:test";
import { createComponent } from "@solidjs/web";
import ContextUsed from "../../../../../src/features/session/ContextUsed";
import { after, mount } from "../../mount";

test.each(["Compact conversation", "Clear conversation"])(
  "Given Claude Code refuses, when the user picks %s, then they're told why and the menu takes a pick again",
  async (name) => {
    const asked: string[] = [];
    const page = await mount(() =>
      createComponent(ContextUsed, {
        session: { isBusy: false },
        onUpkeep: async (command) => {
          asked.push(command);
          throw new Error(`spot: ${command}: Claude Code refused`);
        },
      }),
    );
    const pick = async () => {
      await after(() => page.querySelector<HTMLElement>("button")?.click());
      await after(() =>
        [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')]
          .findLast((item) => item.textContent === name)
          ?.click(),
      );
    };
    await pick();
    await pick();
    expect([asked.length, (await notices()).at(-1)?.title]).toEqual([
      2,
      `spot: ${asked[0]}: Claude Code refused`,
    ]);
  },
);
