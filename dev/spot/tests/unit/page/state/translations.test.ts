import { asked, notices, replyWithId, settle } from "../browser";
import { expect, test } from "bun:test";
import { createMemo, createRoot, flush } from "solid-js";
import { setLanguage } from "../../../../src/i18n/language";
import { open, settle as settleResult } from "../../../../src/state/commands";
import { translationOf } from "../../../../src/state/translations";

// Has the page show `name`, once Solid has flushed the change.
function inLanguage(name: "en" | "ja"): void {
  setLanguage(name);
  flush();
}

// Gives the result of each block from the `first`th to the one before `end` its translation, as
// "Block" and its number from 1.
function answerEach(first: number, end: number): void {
  for (let index = first; index < end; index += 1) {
    settleResult(idAt(index), { text: `Block ${index + 1}` });
  }
}

// The id that the server gives the command of the `index`th block that a case reads.
function idAt(index: number): string {
  return `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`;
}

// Reads `sources` in the language in use, each block's command taking the id idAt() gives it from
// `first`, and gives the parameters of each translation that the page asked for.
async function read(sources: string[], first = 0): Promise<unknown[]> {
  open();
  sources.forEach((_, index) => replyWithId("POST /api/commands, tree", idAt(first + index)));
  for (const source of sources) translationOf(source);
  await settle();
  return asked.map(({ body }) => JSON.parse(body ?? "{}"));
}

test("Given a block of prose read for the first time, when its translation comes, then the page asked for it into the language in use, and the block then reads in it, tracked", async () => {
  inLanguage("en");
  const [shown, dispose] = createRoot((dispose) => [
    createMemo(() => translationOf("このファイルは**開いてすぐ**読めます。")),
    dispose,
  ]);
  flush();
  const before = shown();
  const params = await read(["このファイルは**開いてすぐ**読めます。"]);
  settleResult(idAt(0), { text: "This file reads **as soon as it opens**." });
  await settle();
  flush();
  expect([before, params, shown()]).toEqual([
    undefined,
    [
      {
        command: "translate",
        params: { text: "このファイルは**開いてすぐ**読めます。", language: "en" },
      },
    ],
    "This file reads **as soon as it opens**.",
  ]);
  dispose();
});

test("Given a block whose translation the page asked for, when the block is read again, then the page asks for it no more", async () => {
  inLanguage("en");
  await read(["一度だけ訳します。"]);
  settleResult(idAt(0), { text: "It's translated once." });
  await settle();
  asked.length = 0;
  await settle();
  expect([translationOf("一度だけ訳します。"), asked]).toEqual(["It's translated once.", []]);
});

test("Given a block translated into English, when the page shows Japanese, then the page asks for it into Japanese", async () => {
  inLanguage("en");
  await read(["Read it in both."]);
  settleResult(idAt(0), { text: "Read it in both." });
  asked.length = 0;
  inLanguage("ja");
  const params = await read(["Read it in both."], 1);
  settleResult(idAt(1), { text: "両方で読みます。" });
  await settle();
  expect([params, translationOf("Read it in both.")]).toEqual([
    [{ command: "translate", params: { text: "Read it in both.", language: "ja" } }],
    "両方で読みます。",
  ]);
  inLanguage("en");
});

test("Given 9 blocks read at once, when the page asks for them, then 8 go first, and the 9th once one of them has come", async () => {
  inLanguage("en");
  const sources = Array.from({ length: 9 }, (_, index) => `ブロック ${index + 1}`);
  const first = (await read(sources)).length;
  asked.length = 0;
  answerEach(0, 1);
  await settle();
  const then = asked.map(({ body }) => JSON.parse(body ?? "{}"));
  answerEach(1, 9);
  await settle();
  expect([first, then, translationOf("ブロック 9")]).toEqual([
    8,
    [{ command: "translate", params: { text: "ブロック 9", language: "en" } }],
    "Block 9",
  ]);
});

test("Given two blocks whose translation fails for one reason, when their refusals come, then each block stays as written, and the user is told why once", async () => {
  inLanguage("en");
  const before = (await notices()).length;
  await read(["失敗します。", "これも失敗します。"]);
  settleResult(idAt(0), { error: "spot: Haiku didn't translate the block: aborted" });
  settleResult(idAt(1), { error: "spot: Haiku didn't translate the block: aborted" });
  await settle();
  expect([
    translationOf("失敗します。"),
    translationOf("これも失敗します。"),
    (await notices()).slice(before),
  ]).toEqual([
    undefined,
    undefined,
    [{ type: "error", title: "spot: Haiku didn't translate the block: aborted" }],
  ]);
});

test("Given a result with no text, when it comes, then the block stays as written, and the user is told that the result has no text", async () => {
  inLanguage("en");
  await read(["結果に訳がありません。"]);
  settleResult(idAt(0), { submitted: true });
  await settle();
  expect([translationOf("結果に訳がありません。"), (await notices()).at(-1)]).toEqual([
    undefined,
    { type: "error", title: 'spot: the translate result has no "text" text' },
  ]);
});
