// TODO(rn@ccpm): task 005 builds translatedDiff.ts, and removes each test.failing here.
import { expect, test } from "bun:test";
import { diffDrawnFrom } from "../../../../../src/features/sheet/translatedDiff";

const HEADER = "diff --git a/src/a.ts b/src/a.ts\n--- a/src/a.ts\n+++ b/src/a.ts\n";

test.failing(
  "Given the diff of a file that changes a line between two others, with each side's file translated, when the diff is drawn from them, then each removed line reads as its old side's line and each other as its new side's, at the same numbers, and each side's file as its translation",
  () => {
    const diff = {
      diff: `${HEADER}@@ -1,3 +1,3 @@ title\n // 一行目\n-// 古い行\n+// 新しい行\n run();\n`,
      sides: {
        old: "// 一行目\n// 古い行\nrun();\n",
        new: "// 一行目\n// 新しい行\nrun();\n",
      },
    };
    const sides = {
      old: ["// Line one", "// An old line", "run();"],
      new: ["// Line one", "// A new line", "run();"],
    };
    expect(diffDrawnFrom(diff, sides)).toEqual({
      diff: `${HEADER}@@ -1,3 +1,3 @@ title\n // Line one\n-// An old line\n+// A new line\n run();\n`,
      sides: {
        old: "// Line one\n// An old line\nrun();\n",
        new: "// Line one\n// A new line\nrun();\n",
      },
    });
  },
);

test.failing(
  "Given the diff of a hunk lower in the file, when the diff is drawn from each side's translation, then each line reads as the line of its number on its side, not of its place in the hunk",
  () => {
    const diff = {
      diff: `${HEADER}@@ -3 +3 @@\n-// 三行目\n+// 三行目です\n`,
      sides: { old: "a();\nb();\n// 三行目\n", new: "a();\nb();\n// 三行目です\n" },
    };
    const sides = {
      old: ["a();", "b();", "// Line three"],
      new: ["a();", "b();", "// It's line three"],
    };
    expect(diffDrawnFrom(diff, sides)).toEqual({
      diff: `${HEADER}@@ -3 +3 @@\n-// Line three\n+// It's line three\n`,
      sides: { old: "a();\nb();\n// Line three\n", new: "a();\nb();\n// It's line three\n" },
    });
  },
);

test.failing(
  "Given the diff of a file added whole, which gives no sides, when the diff is drawn from its new side's translation, then its lines read translated, and it still gives no sides",
  () => {
    const diff = {
      diff: "diff --git a/a.ts b/a.ts\n--- /dev/null\n+++ b/a.ts\n@@ -0,0 +1,2 @@\n+// 足した\n+run();\n",
      sides: null,
    };
    expect(diffDrawnFrom(diff, { old: [], new: ["// Added", "run();"] })).toEqual({
      diff: "diff --git a/a.ts b/a.ts\n--- /dev/null\n+++ b/a.ts\n@@ -0,0 +1,2 @@\n+// Added\n+run();\n",
      sides: null,
    });
  },
);

test.failing(
  "Given the diff of a file whose last line has no line end, when the diff is drawn from each side's translation, then git's note of it stays as written, and each side's file ends as it did",
  () => {
    const diff = {
      diff: `${HEADER}@@ -1 +1 @@\n-// 古い\n\\ No newline at end of file\n+// 新しい\n\\ No newline at end of file\n`,
      sides: { old: "// 古い", new: "// 新しい" },
    };
    expect(diffDrawnFrom(diff, { old: ["// Old"], new: ["// New"] })).toEqual({
      diff: `${HEADER}@@ -1 +1 @@\n-// Old\n\\ No newline at end of file\n+// New\n\\ No newline at end of file\n`,
      sides: { old: "// Old", new: "// New" },
    });
  },
);
