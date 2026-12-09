import { asked, notices, replyWithId, settle } from "../browser";
import { afterEach, expect, test } from "bun:test";
import { createMemo, createRoot, flush } from "solid-js";
import { setLanguage } from "../../../../src/i18n/language";
import { open, settle as settleResult } from "../../../../src/state/commands";
import { translationOf, translatorOf } from "../../../../src/state/translations";

// What the browser keeps for the page goes with each case, as a case that reads a block kept
// before says so.
afterEach(() => localStorage.clear());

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
  for (const source of sources) translationOf(source, "markdown");
  await settle();
  return asked.map(({ body }) => JSON.parse(body ?? "{}"));
}

test("Given a block of prose read for the first time, when its translation comes, then the page asked for it into the language in use, and the block then reads in it, tracked", async () => {
  inLanguage("en");
  const [shown, dispose] = createRoot((dispose) => [
    createMemo(() => translationOf("このファイルは**開いてすぐ**読めます。", "markdown")),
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
        params: {
          text: "このファイルは**開いてすぐ**読めます。",
          language: "en",
          form: "markdown",
        },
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
  expect([translationOf("一度だけ訳します。", "markdown"), asked]).toEqual([
    "It's translated once.",
    [],
  ]);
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
  expect([params, translationOf("Read it in both.", "markdown")]).toEqual([
    [
      {
        command: "translate",
        params: { text: "Read it in both.", language: "ja", form: "markdown" },
      },
    ],
    "両方で読みます。",
  ]);
  inLanguage("en");
});

test("Given a block translated as a block of Markdown, when the same text is read as a paragraph of plain text, then the page asks for it as plain text", async () => {
  inLanguage("en");
  await read(["同じ文です。"]);
  settleResult(idAt(0), { text: "The same sentence." });
  await settle();
  asked.length = 0;
  open();
  replyWithId("POST /api/commands, tree", idAt(1));
  const before = translationOf("同じ文です。", "text");
  await settle();
  const params = asked.map(({ body }) => JSON.parse(body ?? "{}"));
  settleResult(idAt(1), { text: "The same sentence, as plain text." });
  await settle();
  expect([before, params, translationOf("同じ文です。", "text")]).toEqual([
    undefined,
    [{ command: "translate", params: { text: "同じ文です。", language: "en", form: "text" } }],
    "The same sentence, as plain text.",
  ]);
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
  expect([first, then, translationOf("ブロック 9", "markdown")]).toEqual([
    8,
    [{ command: "translate", params: { text: "ブロック 9", language: "en", form: "markdown" } }],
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
    translationOf("失敗します。", "markdown"),
    translationOf("これも失敗します。", "markdown"),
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
  expect([translationOf("結果に訳がありません。", "markdown"), (await notices()).at(-1)]).toEqual([
    undefined,
    { type: "error", title: 'spot: the translate result has no "text" text' },
  ]);
});

test("Given prose in the language in use, when the page asks how to read it, then it reads as written, and no block of it goes to Haiku", async () => {
  inLanguage("en");
  const translator = translatorOf(["Read it as written.", "Usage"], "markdown");
  await settle();
  expect([translator, asked]).toEqual([undefined, []]);
});

test("Given prose in the other language, when the page asks how to read it, then each block reads in the translation that Haiku gives into the language in use, in the form that the page names", async () => {
  inLanguage("ja");
  open();
  replyWithId("POST /api/commands, tree", idAt(0));
  const translator = translatorOf(["Read it in Japanese."], "text");
  translator?.("Read it in Japanese.");
  await settle();
  const params = asked.map(({ body }) => JSON.parse(body ?? "{}"));
  settleResult(idAt(0), { text: "日本語で読みます。" });
  await settle();
  expect([params, translator?.("Read it in Japanese.")]).toEqual([
    [
      {
        command: "translate",
        params: { text: "Read it in Japanese.", language: "ja", form: "text" },
      },
    ],
    "日本語で読みます。",
  ]);
  inLanguage("en");
});

test("Given prose with no letter, when the page asks how to read it, then it reads as written", () => {
  inLanguage("en");
  expect(translatorOf(["123"], "markdown")).toBeUndefined();
});

test("Given a block translated on a page before, when a page opened again reads it, then it reads in its translation at once, and the page asks for it no more", async () => {
  inLanguage("en");
  await read(["前のページで訳しました。"]);
  settleResult(idAt(0), { text: "It was translated on the page before." });
  await settle();
  asked.length = 0;
  // The module anew, as a page opened again loads it.
  const again: typeof import("../../../../src/state/translations") = await import(
    `../../../../src/state/translations.ts?${"again"}`
  );
  const shown = again.translationOf("前のページで訳しました。", "markdown");
  await settle();
  expect([shown, asked]).toEqual(["It was translated on the page before.", []]);
});

test("Given the browser's room for the page full, when a translation comes, then the page forgets the translations it kept before, keeps the new one, and leaves what another page of its address keeps", async () => {
  inLanguage("en");
  localStorage.setItem("another page", "its own");
  await read(["先に訳しました。"]);
  settleResult(idAt(0), { text: "It was translated first." });
  await settle();
  // happy-dom keeps whatever it's given, where the HTML standard has the browser refuse a value
  // past its room with QuotaExceededError
  // (https://html.spec.whatwg.org/multipage/webstorage.html#dom-storage-setitem), so the case puts
  // the refusal back for the next value.
  const room = localStorage;
  let refused = false;
  const full = new Proxy(room, {
    get(target, name) {
      if (name !== "setItem" || refused) {
        const value = Reflect.get(target, name);
        return typeof value === "function" ? value.bind(target) : value;
      }
      return () => {
        refused = true;
        throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
      };
    },
  });
  Object.defineProperty(globalThis, "localStorage", { value: full, configurable: true });
  asked.length = 0;
  await read(["後で訳しました。"], 1);
  settleResult(idAt(1), { text: "It was translated later." });
  await settle();
  Object.defineProperty(globalThis, "localStorage", { value: room, configurable: true });
  const again: typeof import("../../../../src/state/translations") = await import(
    `../../../../src/state/translations.ts?${"full"}`
  );
  replyWithId("POST /api/commands, tree", idAt(2));
  const shown = [
    again.translationOf("先に訳しました。", "markdown"),
    again.translationOf("後で訳しました。", "markdown"),
  ];
  settleResult(idAt(2), { text: "It was translated first." });
  await settle();
  expect([...shown, localStorage.getItem("another page")]).toEqual([
    undefined,
    "It was translated later.",
    "its own",
  ]);
});
