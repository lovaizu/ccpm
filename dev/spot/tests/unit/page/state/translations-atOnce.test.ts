import { bodiesAsked, commandIdAt, replyTimes, settle } from "../browser";
import { expect, test } from "bun:test";
import * as v from "valibot";
import { open, settle as settleResult } from "../../../../src/state/commands";
import { translationOfFile } from "../../../../src/state/translations";

const Asked = v.object({
  command: v.string(),
  params: v.object({ blocks: v.optional(v.array(v.object({ id: v.number() }))) }),
});

test("Given 16 requests under way of a file whose other passages wait, when another file is translated, then its first passage and its names each wait until one of the 16 ends, and go before those", async () => {
  open();
  replyTimes("POST /api/commands, tree", 20);
  // A run longer than any passage goes as one of its own.
  const text = "// 一度に訳します。".padEnd(5001, "。");
  const runs = Array.from({ length: 20 }, (_, index) => ({ id: index + 1, text: text + index }));
  translationOfFile({ path: "src/long.ts", form: "source", blocks: runs });
  await settle();
  settleResult(commandIdAt(0), {});
  settleResult(commandIdAt(1), { names: [] });
  await settle();
  const atOnce = bodiesAsked().length - 2;
  translationOfFile({ path: "src/next.ts", form: "source", blocks: [{ id: 99, text }] });
  await settle();
  const waiting = bodiesAsked().length - 2;
  settleResult(commandIdAt(2), {});
  settleResult(commandIdAt(3), {});
  await settle();
  const next = bodiesAsked()
    .slice(-2)
    .map((body) => v.parse(Asked, body));
  expect([atOnce, waiting, next]).toEqual([
    16,
    16,
    [
      { command: "passage", params: { blocks: [{ id: 99 }] } },
      { command: "names", params: {} },
    ],
  ]);
});
