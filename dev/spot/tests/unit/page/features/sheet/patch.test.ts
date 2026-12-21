import { expect, test } from "bun:test";
import {
  countOn,
  hunksOf,
  isOn,
  sidesOfDiff,
  wholeSidesOf,
} from "../../../../../src/features/sheet/patch";

test("Given a hunk that changes a line between two unchanged ones, when its hunks are read, then each line has its kind, its text, and its number on each side, the side it isn't on giving the line that comes next there", () => {
  const diff = "--- a/a.md\n+++ b/a.md\n@@ -4,3 +4,3 @@ title\n one\n-two\n+2\n three\n";
  expect(hunksOf(diff)).toEqual([
    {
      old: 4,
      new: 4,
      lines: [
        { kind: "unchanged", old: 4, new: 4, text: "one" },
        { kind: "removed", old: 5, new: 5, text: "two" },
        { kind: "added", old: 6, new: 5, text: "2" },
        { kind: "unchanged", old: 6, new: 6, text: "three" },
      ],
    },
  ]);
});

test("Given a hunk that only adds lines after a line, when its hunks are read, then its old side starts at the line after the one it follows", () => {
  expect(hunksOf("@@ -5,0 +6,1 @@\n+six\n")).toEqual([
    { old: 6, new: 6, lines: [{ kind: "added", old: 6, new: 6, text: "six" }] },
  ]);
});

test("Given a hunk that only removes a line, when its hunks are read, then its new side starts at the line after the one it follows", () => {
  expect(hunksOf("@@ -2 +1,0 @@\n-two\n")).toEqual([
    { old: 2, new: 2, lines: [{ kind: "removed", old: 2, new: 2, text: "two" }] },
  ]);
});

test("Given two hunks, a removed line that starts as a header does, and git's note of a missing newline, when its hunks are read, then each hunk holds its own lines and the note is no line", () => {
  const diff = "@@ -1 +1 @@\n-a\n+b\n@@ -9 +9 @@\n--- c\n+d\n\\ No newline at end of file\n";
  expect(hunksOf(diff)).toEqual([
    {
      old: 1,
      new: 1,
      lines: [
        { kind: "removed", old: 1, new: 1, text: "a" },
        { kind: "added", old: 2, new: 1, text: "b" },
      ],
    },
    {
      old: 9,
      new: 9,
      lines: [
        { kind: "removed", old: 9, new: 9, text: "-- c" },
        { kind: "added", old: 10, new: 9, text: "d" },
      ],
    },
  ]);
});

test("Given no diff, when its hunks are read, then there are none", () => {
  expect(hunksOf("")).toEqual([]);
});

test("Given the diff of a file added whole, when its whole sides are read, then the old side is empty and the new holds each added line", () => {
  const diff =
    "diff --git a/a.md b/a.md\nnew file mode 100644\n--- /dev/null\n+++ b/a.md\n@@ -0,0 +1,2 @@\n+# A\n+text\n";
  expect(wholeSidesOf(diff)).toEqual({ old: "", new: "# A\ntext\n" });
});

test("Given the diff of a file removed whole, when its whole sides are read, then the old side holds each removed line and the new is empty", () => {
  const diff =
    "diff --git a/a.md b/a.md\ndeleted file mode 100644\n--- a/a.md\n+++ /dev/null\n@@ -1,2 +0,0 @@\n-# A\n-text\n";
  expect(wholeSidesOf(diff)).toEqual({ old: "# A\ntext\n", new: "" });
});

test("Given the diff of a file changed in part, when its whole sides are read, then there are none", () => {
  expect(wholeSidesOf("--- a/a.md\n+++ b/a.md\n@@ -1 +1 @@\n-a\n+b\n")).toBeUndefined();
});

test("Given a changed file whose removed line reads as the header of a removed file, when its whole sides are read, then there are none", () => {
  expect(wholeSidesOf("--- a/a.md\n+++ b/a.md\n@@ -1 +1 @@\n--- /dev/null\n+b\n")).toBeUndefined();
});

test("Given the diff of a change of a file's mode alone, which has no hunk, when its whole sides are read, then there are none", () => {
  expect(
    wholeSidesOf("diff --git a/a.md b/a.md\nold mode 100644\nnew mode 100755\n"),
  ).toBeUndefined();
});

test("Given each kind of line, when the side it's on is asked, then a removed line is on the old side alone, an added line on the new alone, and an unchanged line on both", () => {
  expect([
    [isOn("removed", "old"), isOn("removed", "new")],
    [isOn("added", "old"), isOn("added", "new")],
    [isOn("unchanged", "old"), isOn("unchanged", "new")],
  ]).toEqual([
    [true, false],
    [false, true],
    [true, true],
  ]);
});

test("Given a hunk of an unchanged line, two removed lines, and an added one, when the count of its lines on each side is asked, then the old side holds three and the new two", () => {
  const [hunk] = hunksOf("@@ -1,3 +1,2 @@\n a\n-b\n-c\n+d\n");
  expect(hunk === undefined ? undefined : [countOn(hunk, "old"), countOn(hunk, "new")]).toEqual([
    3, 2,
  ]);
});

test("Given a diff that gives the file's sides, when its sides are asked, then they're the sides it gives", () => {
  const sides = { old: "a\n", new: "b\n" };
  expect(sidesOfDiff({ diff: "@@ -1 +1 @@\n-a\n+b\n", sides })).toEqual(sides);
});

test("Given the diff of a file added whole, which gives no sides, when its sides are asked, then they're read from the diff", () => {
  const diff = "--- /dev/null\n+++ b/a.md\n@@ -0,0 +1 @@\n+a\n";
  expect(sidesOfDiff({ diff, sides: null })).toEqual({ old: "", new: "a\n" });
});

test("Given a diff that gives no sides and holds neither whole, as for a diff too large, when its sides are asked, then there are none", () => {
  expect(sidesOfDiff({ diff: "@@ -1 +1 @@\n-a\n+b\n", sides: null })).toBeUndefined();
});
