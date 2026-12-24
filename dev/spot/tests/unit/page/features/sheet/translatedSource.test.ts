import { asked, replyTimes, settle } from "../../browser";
import { afterEach, expect, test } from "bun:test";
import { type Accessor, createRoot, flush } from "solid-js";
import { answerPieces, firstPassage, passagesAsked } from "../../sourcePassages";
import { translatesDiff, translatesFile } from "../../../../../src/features/sheet/translatedSource";
import { setLanguage } from "../../../../../src/i18n/language";
import { open } from "../../../../../src/state/commands";
import type { Diff } from "../../../../../src/state/pullRequest";

afterEach(() => localStorage.clear());

type Shown<T> = { shown: Accessor<T | undefined>; isTranslating: Accessor<boolean> };

type Read<T> = [shown: T | undefined, isTranslating: boolean];

// What a kind's part shows as the page reads it where a component runs, at first and after each
// answer, with every passage that it asked for.
async function readTracked<T>(
  part: () => Shown<T>,
  ...answers: (() => Promise<void>)[]
): Promise<{ read: Read<T>[]; asked: unknown[] }> {
  setLanguage("en");
  open();
  asked.length = 0;
  replyTimes("POST /api/commands, tree", answers.length);
  const [{ shown, isTranslating }, dispose] = createRoot((dispose) => [part(), dispose]);
  flush();
  await settle();
  const read: Read<T>[] = [[shown(), isTranslating()]];
  for (const answer of answers) {
    await answer();
    read.push([shown(), isTranslating()]);
  }
  dispose();
  return { read, asked: passagesAsked() };
}

const fileOf = (path: string, lines: string[]) => () =>
  translatesFile({ path, lines: () => lines, rendered: () => false, translated: () => true });

const diffOf = (path: string, diff: Diff) => () =>
  translatesDiff({ path, diff: () => diff, rendered: () => false, translated: () => true });

test("Given an English code file with Japanese comments for a page in English, when its lines are read in the page's language, then each run goes with its first line's number, the English one too, and its lines read as written until the translation comes, then from it, each on its number", async () => {
  const lines = ["const limit = 3;", "run(limit);", "", "// 上限まで回します。", "loop(limit);"];
  expect(
    await readTracked(fileOf("src/loop.ts", lines), () =>
      answerPieces(0, [4, "上限まで回します。", "Loops up to the limit."]),
    ),
  ).toEqual({
    read: [
      [lines, true],
      [[...lines.slice(0, 3), "// Loops up to the limit.", "loop(limit);"], false],
    ],
    asked: [
      firstPassage("src/loop.ts", [
        { id: 1, text: "const limit = 3;\nrun(limit);" },
        { id: 4, text: "// 上限まで回します。\nloop(limit);" },
      ]),
    ],
  });
});

test("Given a file that holds no letter, when its lines are read in the page's language, then they read as written, and nothing goes to be translated", async () => {
  const lines = ["[", "  1,", "  2", "]"];
  expect(await readTracked(fileOf("sizes.json", lines))).toEqual({
    read: [[lines, false]],
    asked: [],
  });
});

test("Given the diff of a file with both sides in Japanese, when it's read in the page's language, then the new side's runs go first, then with its names those that the old side alone holds, and each line reads from its side's translation", async () => {
  const diff: Diff = {
    diff: "diff --git a/a.ts b/a.ts\n--- a/a.ts\n+++ b/a.ts\n@@ -1,3 +1,3 @@\n // 一行目\n \n-// 古い行\n+// 新しい行\n",
    sides: { old: "// 一行目\n\n// 古い行\n", new: "// 一行目\n\n// 新しい行\n" },
  };
  const { read, asked } = await readTracked(
    diffOf("a.ts", diff),
    () => answerPieces(0, [1, "一行目", "Line one"], [3, "新しい行", "A new line"]),
    () => answerPieces(1, [3, "古い行", "An old line"]),
  );
  const first = { id: 1, text: "// 一行目" };
  expect([read[0], read.at(-1), asked]).toEqual([
    [diff, true],
    [
      {
        diff: "diff --git a/a.ts b/a.ts\n--- a/a.ts\n+++ b/a.ts\n@@ -1,3 +1,3 @@\n // Line one\n \n-// An old line\n+// A new line\n",
        sides: { old: "// Line one\n\n// An old line\n", new: "// Line one\n\n// A new line\n" },
      },
      false,
    ],
    [
      firstPassage("a.ts", [first, { id: 3, text: "// 新しい行" }]),
      {
        command: "passage",
        params: {
          language: "en",
          model: "sonnet",
          form: "source",
          blocks: [{ id: 3, text: "// 古い行" }],
          names: [],
          context: { above: [{ id: 0, text: "a.ts" }], around: [first] },
        },
      },
    ],
  ]);
});

test("Given the diff of a file that gives no sides and holds neither whole, as one too large, when it's read in the page's language, then there's no translation of it, and none goes to be translated", async () => {
  const diff: Diff = { diff: "@@ -1 +1 @@\n-// 古い\n+// 新しい\n", sides: null };
  expect(await readTracked(diffOf("large.ts", diff))).toEqual({
    read: [[undefined, false]],
    asked: [],
  });
});
