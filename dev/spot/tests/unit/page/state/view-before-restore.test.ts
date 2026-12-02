import { asked, settle } from "../browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { isRestored, keepView, keptView, viewNow } from "../../../../src/state/view";

test("Given a page that hasn't what the server kept, when the user stands somewhere, then the page knows it and the server is told nothing", async () => {
  asked.length = 0;
  keepView({ picked: "a.md" });
  flush();
  await settle();
  expect([isRestored(), keptView(), viewNow(), asked]).toEqual([
    false,
    { seen: [], picked: "a.md" },
    { seen: [], picked: "a.md" },
    [],
  ]);
});
