import { settle } from "../../browser";
import { expect, test } from "bun:test";
import { createMemo, createRoot, flush } from "solid-js";
import { createLasting } from "../../../../../src/elements/markdownView/lasting";

test("Given a value that comes later, made by the part that first reads it, when that part is gone before the value comes, then the value comes for the next part that reads it, loaded once", async () => {
  let loads = 0;
  let give!: (value: string) => void;
  let lasting: (() => string | undefined) | undefined;
  const dispose = createRoot((dispose) => {
    createMemo(() => {
      lasting ??= createLasting(() => {
        loads += 1;
        return new Promise<string>((resolve) => (give = resolve));
      });
      return lasting();
    });
    return dispose;
  });
  flush();
  const before = lasting?.();
  dispose();
  give("the value");
  await settle();
  flush();
  expect([before, lasting?.(), loads]).toEqual([undefined, "the value", 1]);
});
