import { asked, bodiesAsked, commandIdAt, replyTimes, settle } from "../../browser";
import { afterEach, expect, test } from "bun:test";
import { createMemo, createRoot, flush } from "solid-js";
import {
  translatedDiffOf,
  translatedLinesOf,
} from "../../../../../src/features/sheet/translatedSource";
import { setLanguage } from "../../../../../src/i18n/language";
import { open, settle as settleResult } from "../../../../../src/state/commands";
import type { Diff } from "../../../../../src/state/pullRequest";

afterEach(() => localStorage.clear());

// What `read` gives as the page reads it where a component runs, before and after the page's
// translations come, which `answer` settles.
async function readTracked<T>(
  read: () => T,
  asking: number,
  answer: () => void,
): Promise<{ before: T; after: T; asked: unknown[] }> {
  setLanguage("en");
  open();
  asked.length = 0;
  replyTimes("POST /api/commands, tree", asking);
  const [shown, dispose] = createRoot((dispose) => [createMemo(read), dispose]);
  flush();
  const before = shown();
  await settle();
  const given = bodiesAsked();
  answer();
  await settle();
  flush();
  const after = shown();
  dispose();
  return { before, after, asked: given };
}

test("Given a file's lines in Japanese for a page in English, when they're read in the page's language, then each run goes to be translated as source, and its lines read as written until its translation comes, then from it, each on its number, the blank line between as written", async () => {
  const lines = ["{", '  "note": "読めます。"', "}", "", "// 次です。"];
  const read = await readTracked(
    () => translatedLinesOf(lines),
    2,
    () => {
      settleResult(commandIdAt(0), {
        translations: [{ lineNumber: 2, prose: "読めます。", translation: "It reads." }],
      });
      settleResult(commandIdAt(1), {
        translations: [{ lineNumber: 1, prose: "次です。", translation: "It's next." }],
      });
    },
  );
  expect(read).toEqual({
    before: lines,
    after: ["{", '  "note": "It reads."', "}", "", "// It's next."],
    asked: [
      {
        command: "translate",
        params: { text: '{\n  "note": "読めます。"\n}', language: "en", form: "source" },
      },
      { command: "translate", params: { text: "// 次です。", language: "en", form: "source" } },
    ],
  });
});

test("Given an English code file with Japanese comments for a page in English, when its lines are read in the page's language, then each run goes to be translated as source, the English one too, and its comments read from the translation", async () => {
  const lines = ["const limit = 3;", "run(limit);", "", "// 上限まで回します。", "loop(limit);"];
  const read = await readTracked(
    () => translatedLinesOf(lines),
    2,
    () => {
      settleResult(commandIdAt(0), { translations: [] });
      settleResult(commandIdAt(1), {
        translations: [
          { lineNumber: 1, prose: "上限まで回します。", translation: "Loops up to the limit." },
        ],
      });
    },
  );
  expect(read).toEqual({
    before: lines,
    after: ["const limit = 3;", "run(limit);", "", "// Loops up to the limit.", "loop(limit);"],
    asked: ["const limit = 3;\nrun(limit);", "// 上限まで回します。\nloop(limit);"].map((text) => ({
      command: "translate",
      params: { text, language: "en", form: "source" },
    })),
  });
});

test("Given a file's run that holds no letter, when its lines are read in the page's language, then they read as written, and the run doesn't go to be translated", async () => {
  const lines = ["[", "  1,", "  2", "]"];
  expect(
    await readTracked(
      () => translatedLinesOf(lines),
      0,
      () => {},
    ),
  ).toEqual({
    before: lines,
    after: lines,
    asked: [],
  });
});

// TODO(rn@ccpm): task 005 builds translatedDiffOf(), and removes test.failing.
test.failing(
  "Given the diff of a file with both sides in Japanese, when it's read in the page's language, then each side's runs go to be translated, a run that both sides hold once, and the diff then reads from each side's translation",
  async () => {
    const diff: Diff = {
      diff: "diff --git a/a.ts b/a.ts\n--- a/a.ts\n+++ b/a.ts\n@@ -1,3 +1,3 @@\n // 一行目\n \n-// 古い行\n+// 新しい行\n",
      sides: { old: "// 一行目\n\n// 古い行\n", new: "// 一行目\n\n// 新しい行\n" },
    };
    const read = await readTracked(
      () => translatedDiffOf(diff),
      3,
      () => {
        settleResult(commandIdAt(0), {
          translations: [{ lineNumber: 1, prose: "一行目", translation: "Line one" }],
        });
        settleResult(commandIdAt(1), {
          translations: [{ lineNumber: 1, prose: "古い行", translation: "An old line" }],
        });
        settleResult(commandIdAt(2), {
          translations: [{ lineNumber: 1, prose: "新しい行", translation: "A new line" }],
        });
      },
    );
    expect(read).toEqual({
      before: diff,
      after: {
        diff: "diff --git a/a.ts b/a.ts\n--- a/a.ts\n+++ b/a.ts\n@@ -1,3 +1,3 @@\n // Line one\n \n-// An old line\n+// A new line\n",
        sides: { old: "// Line one\n\n// An old line\n", new: "// Line one\n\n// A new line\n" },
      },
      asked: ["// 一行目", "// 古い行", "// 新しい行"].map((text) => ({
        command: "translate",
        params: { text, language: "en", form: "source" },
      })),
    });
  },
);

// TODO(rn@ccpm): task 005 builds translatedDiffOf(), and removes test.failing.
test.failing(
  "Given the diff of a file that gives no sides and holds neither whole, as one too large, when it's read in the page's language, then there's no translation of it, and none goes to be translated",
  async () => {
    const diff: Diff = { diff: "@@ -1 +1 @@\n-// 古い\n+// 新しい\n", sides: null };
    expect(
      await readTracked(
        () => translatedDiffOf(diff),
        0,
        () => {},
      ),
    ).toEqual({
      before: undefined,
      after: undefined,
      asked: [],
    });
  },
);
