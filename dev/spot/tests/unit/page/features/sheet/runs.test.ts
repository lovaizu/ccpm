// TODO(rn@ccpm): task 003 builds runs.ts, and removes each test.failing here.
import { expect, test } from "bun:test";
import { LONGEST_RUN, runsOf } from "../../../../../src/features/sheet/runs";

// The lines of a run of `characters` characters in all, its line ends among them: a first line,
// then one that fills the rest, indented under it.
function runOfLength(characters: number): string[] {
  const first = "notes:";
  return [first, `  ${"x".repeat(characters - first.length - "\n  ".length)}`];
}

test.failing("Given no lines, when the source is cut into runs, then there are none", () => {
  expect(runsOf([])).toEqual([]);
});

test.failing(
  "Given lines that are blank or of spaces alone, when the source is cut into runs, then there are none",
  () => {
    expect(runsOf(["", "   ", "\t"])).toEqual([]);
  },
);

test.failing(
  "Given lines with no blank line among them, when the source is cut into runs, then they're one run, its text their lines joined, on the lines it comes from",
  () => {
    expect(runsOf(["{", '  "name": "spot"', "}"])).toEqual([
      { text: '{\n  "name": "spot"\n}', linesFrom1: { start: 1, end: 3 } },
    ]);
  },
);

test.failing(
  "Given lines that a blank line and a line of spaces part, when the source is cut into runs, then each run ends at a blank line, and no blank line lies in a run",
  () => {
    expect(runsOf(["// 一行目と", "// 二行目", "", "run();", "  ", "  // 次です。"])).toEqual([
      { text: "// 一行目と\n// 二行目", linesFrom1: { start: 1, end: 2 } },
      { text: "run();", linesFrom1: { start: 4, end: 4 } },
      { text: "  // 次です。", linesFrom1: { start: 6, end: 6 } },
    ]);
  },
);

test.failing(
  "Given a run of the most characters that a run holds, when the source is cut into runs, then it stays whole",
  () => {
    const lines = runOfLength(LONGEST_RUN);
    expect(runsOf(lines)).toEqual([{ text: lines.join("\n"), linesFrom1: { start: 1, end: 2 } }]);
  },
);

test.failing(
  "Given a run of one character more than a run holds, when the source is cut into runs, then it's cut before its least indented line after its first",
  () => {
    const [first = "", second = ""] = runOfLength(LONGEST_RUN + 1);
    expect(runsOf([first, second])).toEqual([
      { text: first, linesFrom1: { start: 1, end: 1 } },
      { text: second, linesFrom1: { start: 2, end: 2 } },
    ]);
  },
);

test.failing(
  "Given a long run whose lines after its first hold one least indented, when the source is cut into runs, then it's cut before that line, each part staying with the lines within it",
  () => {
    const half = "x".repeat(LONGEST_RUN / 2);
    const lines = ["intro:", `  ${half}`, "next:", `  ${half}`];
    expect(runsOf(lines)).toEqual([
      { text: `intro:\n  ${half}`, linesFrom1: { start: 1, end: 2 } },
      { text: `next:\n  ${half}`, linesFrom1: { start: 3, end: 4 } },
    ]);
  },
);

test.failing(
  "Given a long run whose lines after its first hold several least indented, when the source is cut into runs, then it's cut before the one nearest its middle",
  () => {
    const words = "y".repeat(600);
    const lines = [`one ${words}`, `two ${words}`, `three ${words}`, `four ${words}`];
    expect(runsOf(lines)).toEqual([
      { text: `one ${words}\ntwo ${words}`, linesFrom1: { start: 1, end: 2 } },
      { text: `three ${words}\nfour ${words}`, linesFrom1: { start: 3, end: 4 } },
    ]);
  },
);

test.failing(
  "Given a long run whose halves are long too, when the source is cut into runs, then each half is cut again the same way",
  () => {
    const words = "z".repeat(600);
    const lines = Array.from({ length: 8 }, (_, index) => `${index + 1} ${words}`);
    expect(runsOf(lines)).toEqual([
      { text: `1 ${words}\n2 ${words}`, linesFrom1: { start: 1, end: 2 } },
      { text: `3 ${words}\n4 ${words}`, linesFrom1: { start: 3, end: 4 } },
      { text: `5 ${words}\n6 ${words}`, linesFrom1: { start: 5, end: 6 } },
      { text: `7 ${words}\n8 ${words}`, linesFrom1: { start: 7, end: 8 } },
    ]);
  },
);

test.failing(
  "Given a long run of one line, such as a minified file's, when the source is cut into runs, then it stays whole",
  () => {
    const line = "w".repeat(LONGEST_RUN + 1);
    expect(runsOf([line])).toEqual([{ text: line, linesFrom1: { start: 1, end: 1 } }]);
  },
);
