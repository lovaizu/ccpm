import { app, open, setLanguage, t } from "../../rig";
import { asked, settle } from "../../browser";
import { afterEach, expect, test } from "bun:test";
import { type Accessor, createRoot, flush } from "solid-js";
import { answerPieces, firstPassage, passagesAsked, replyToTranslation } from "../../translating";
import { makeTranslations } from "../../../../../src/translation/translations";
import { translatesDiff, translatesFile } from "../../../../../src/features/sheet/translatedSource";
import type { Diff } from "../../../../../../../plugins/spot/contract/reads";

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
  replyToTranslation(answers.length);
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

// What a kind reads of the open file as it translates it.
function handed(path: string) {
  const translations = makeTranslations({
    ask: app.commands.ask,
    language: app.language,
    model: app.preferences.translationModel,
    link: app.link,
    t,
  });
  return {
    path,
    onClose: () => {},
    rendered: () => false,
    onRendered: () => {},
    translated: () => true,
    onTranslated: () => {},
    model: app.preferences.translationModel,
    onModel: async () => {},
    translate: translations,
    card: () => undefined,
    onCard: () => {},
    lane: { widthPx: () => undefined, onWidthPx: () => {} },
    filesHidden: () => false,
    links: { href: (to: string) => to, open: () => {} },
    image: () => () => new Blob(),
    heading: () => undefined,
    onLanded: () => {},
    language: app.language,
    scheme: app.preferences.schemeInUse,
    onCopy: () => {},
    htmlAddress: () => () => "",
    hearChanges: () => () => {},
  };
}

const fileOf = (path: string, lines: string[]) => () =>
  translatesFile({ ...handed(path), lines: () => lines });

const diffOf = (path: string, diff: Diff) => () =>
  translatesDiff({ ...handed(path), diff: () => diff });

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

test("Given the diff of a file with both sides in Japanese, when it's read in the page's language, then the new side's runs go first, then those that the old side alone holds, with the file's names, and each line reads from its side's translation", async () => {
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
          whole: [{ id: 0, text: "a.ts" }, first, { id: 3, text: "// 古い行" }],
        },
      },
    ],
  ]);
});

test("Given a diff that changes one line of a wrapped comment and adds another comment whole, when it's read in the page's language, then the first goes line by line, each change showing on its own line, and the other goes as one", async () => {
  const diffOfNotes = ([kept, before, after, ...added]: string[]): Diff => ({
    diff: `@@ -1,2 +1,5 @@\n ${kept}\n-${before}\n+${after}\n+\n+${added.join("\n+")}\n`,
    sides: { old: `${kept}\n${before}\n`, new: `${kept}\n${after}\n\n${added.join("\n")}\n` },
  });
  const { read, asked } = await readTracked(
    diffOf(
      "days.ts",
      diffOfNotes(["// 記録は", "// 30 日残る。", "// 90 日残る。", "// 新しい", "// 行です。"]),
    ),
    () =>
      answerPieces(
        0,
        [1, "記録は", "Records stay"],
        [2, "90 日残る。", "for 90 days."],
        [4, "新しい行です。", "A new line."],
      ),
    () => answerPieces(1, [1, "記録は", "Records stay"], [2, "30 日残る。", "for 30 days."]),
  );
  expect([asked[0], read.at(-1)]).toEqual([
    firstPassage("days.ts", [
      { id: 1, text: "// 記録は\n// 90 日残る。" },
      { id: 4, text: "// 新しい行です。" },
    ]),
    [
      diffOfNotes([
        "// Records stay",
        "// for 30 days.",
        "// for 90 days.",
        "// A new",
        "// line.",
      ]),
      false,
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
