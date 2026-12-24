import { bodiesAsked, commandIdAt, replyTimes, settle } from "../browser";
import { expect, test } from "bun:test";
import { open, settle as settleResult } from "../../../../src/state/commands";
import { translationOfFile } from "../../../../src/state/translations";

test("Given 9 files translated at once, when the page asks for their first passages, then 8 go, and the 9th once one of them has come", async () => {
  open();
  replyTimes("POST /api/commands, tree", 9);
  for (let index = 0; index < 9; index += 1) {
    const blocks = [{ id: 1, text: "// 一度に訳します。" }];
    translationOfFile({ path: `src/${index}.ts`, form: "source", blocks });
  }
  await settle();
  const first = bodiesAsked().length;
  settleResult(commandIdAt(0), { names: [], translations: [] });
  await settle();
  expect([first, bodiesAsked().length]).toEqual([8, 9]);
});
