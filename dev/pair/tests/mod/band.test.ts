// The cases of hooks/band.ts, run by `claude plugin test`.
import { expect, test } from "claude-code/testing";
import { linesOf, MAX_BAND_LINES } from "../../../../plugins/pair/hooks/band";
import type { PieceLine, Point, Stage } from "../../../../plugins/pair/hooks/kinds";
import { wordsIn } from "../../../../plugins/pair/hooks/words";

const EN = wordsIn("en");
const JA = wordsIn("ja");

const piece = (name: string, stage: Stage = "working", minutesInStage = 0): PieceLine => ({
  name,
  stage,
  minutesInStage,
  progress: null,
});
const STOPPED_ON_NO_COMPUTER: PieceLine = {
  name: "12-csv",
  stage: "stopped",
  minutesInStage: null,
  progress: "The export is built; CI of #34 failed on lint.",
};
const POINT: Point = {
  id: "p1",
  piece: { repository: "o/r", branch: "feat-x" },
  text: "Merge the pull request?\n1. Yes ★\n2. No\n1 is ready.",
  said: [],
};

test("Given no piece, when linesOf reads none, then it gives []", () => {
  expect(linesOf([], undefined, EN)).toEqual([]);
});

test('Given one piece "feat-x" working for 0 minutes, and then for 3, when linesOf reads it, then it gives ["feat-x · working · just now"] and ["feat-x · working · 3 min"]', () => {
  expect(linesOf([piece("feat-x", "working", 0)], undefined, EN)).toEqual([
    "feat-x · working · just now",
  ]);
  expect(linesOf([piece("feat-x", "working", 3)], undefined, EN)).toEqual([
    "feat-x · working · 3 min",
  ]);
});

test('Given one piece in each of the five stages, when linesOf reads them, then the words are "working", "pair is handling it", "waiting for your answer", "starting anew", and "stopped"', () => {
  const stages: Stage[] = ["working", "settling", "asks-you", "restarting", "stopped"];
  const lines = linesOf(
    stages.map((stage, index) => piece(`p${index}`, stage, 10 - index)),
    undefined,
    EN,
  );
  const found = stages.map((stage) =>
    lines.find((line) => line.startsWith(`p${stages.indexOf(stage)} `)),
  );
  expect(found.map((line) => line?.split(" · ")[1])).toEqual([
    "working",
    "pair is handling it",
    "waiting for your answer",
    "starting anew",
    "stopped",
  ]);
});

test('Given five pieces, when linesOf reads them, then it gives five lines and no "+N more"', () => {
  const lines = linesOf(
    [1, 2, 3, 4, 5].map((index) => piece(`p${index}`)),
    undefined,
    EN,
  );
  expect(lines).toHaveLength(5);
  expect(lines.some((line) => line.startsWith("+"))).toBe(false);
});

test('Given six pieces, and twelve pieces, when linesOf reads each, then it gives five lines and "+1 more", and five lines and "+7 more"', () => {
  const six = linesOf(
    [1, 2, 3, 4, 5, 6].map((index) => piece(`p${index}`)),
    undefined,
    EN,
  );
  expect(six).toHaveLength(6);
  expect(six.slice(0, 5).every((line) => line.includes(" · "))).toBe(true);
  expect(six.at(-1)).toBe("+1 more");
  const twelve = linesOf(
    Array.from({ length: 12 }, (_, index) => piece(`p${index}`)),
    undefined,
    EN,
  );
  expect(twelve).toHaveLength(6);
  expect(twelve.at(-1)).toBe("+7 more");
});

test("Given pieces of which one asks, one has been 20 minutes in its stage, one 5, and two 5 in the order given, when linesOf reads them, then the asking one comes first, then the longest in its stage, and the ties in the order given", () => {
  const lines = linesOf(
    [
      piece("calm-first", "working", 5),
      piece("long", "working", 20),
      piece("asks", "asks-you", 1),
      piece("calm-second", "working", 5),
    ],
    undefined,
    EN,
  );
  expect(lines.map((line) => line.split(" · ")[0])).toEqual([
    "asks",
    "long",
    "calm-first",
    "calm-second",
  ]);
});

test("Given more than five pieces in which the newest asks nothing, when linesOf reads them, then the lines left out are the newest in their stage", () => {
  const pieces = [
    piece("asks-new", "asks-you", 0),
    ...[1, 2, 3, 4].map((index) => piece(`old-${index}`, "working", 30 - index)),
    piece("newest", "working", 0),
  ];
  const lines = linesOf(pieces, undefined, EN);
  expect(lines).toHaveLength(6);
  expect(lines.some((line) => line.startsWith("newest"))).toBe(false);
  expect(lines.at(-1)).toBe("+1 more");
});

test('Given a piece that runs on no computer, with no age and the progress "The export is built; CI of #34 failed on lint.", when linesOf reads it, then its line is its name, "stopped", and the progress, with no age', () => {
  expect(linesOf([STOPPED_ON_NO_COMPUTER], undefined, EN)).toEqual([
    "12-csv · stopped · The export is built; CI of #34 failed on lint.",
  ]);
});

test("Given a piece that runs on no computer and has no age, and one working for 5 minutes, when linesOf reads them, then the one that has an age comes first, as the age of the other counts as none", () => {
  const lines = linesOf([STOPPED_ON_NO_COMPUTER, piece("busy", "working", 5)], undefined, EN);
  expect(lines.map((line) => line.split(" · ")[0])).toEqual(["busy", "12-csv"]);
});

test('Given a piece that runs on no computer and asks you, with an age and no progress, when linesOf reads it, then its line is its name, "waiting for your answer", and its age', () => {
  const asking: PieceLine = {
    ...STOPPED_ON_NO_COMPUTER,
    stage: "asks-you",
    minutesInStage: 2,
    progress: null,
  };
  expect(linesOf([asking], undefined, EN)).toEqual(["12-csv · waiting for your answer · 2 min"]);
});

test("Given an open point whose text has the question, two options, and the recommendation, and two pieces, when linesOf reads them, then the point's lines come first, each of its text's lines whole, none cut and none added, and the pieces' lines follow", () => {
  const lines = linesOf([piece("a"), piece("b")], POINT, EN);
  expect(lines).toEqual([
    ...POINT.text.split("\n"),
    "a · working · just now",
    "b · working · just now",
  ]);
});

test('Given an open point with two said texts, one of three lines, and two pieces, when linesOf reads them, then one line "The piece said:" follows the point, then each text whole, then the pieces\' lines', () => {
  const open = { ...POINT, said: ["It is ready.\nTests pass.\nNothing else.", "Done."] };
  const lines = linesOf([piece("a")], open, EN);
  expect(lines).toEqual([
    ...open.text.split("\n"),
    "The piece said:",
    "It is ready.",
    "Tests pass.",
    "Nothing else.",
    "Done.",
    "a · working · just now",
  ]);
});

test("Given an open point and two said texts of which the second would pass MAX_BAND_LINES, when linesOf reads them, then the first text shows whole, the second shows nowhere, and the lines are MAX_BAND_LINES at most", () => {
  const first = Array.from({ length: 6 }, (_, index) => `first ${index}`);
  const second = Array.from({ length: 12 }, (_, index) => `second ${index}`);
  const open = { ...POINT, said: [first.join("\n"), second.join("\n")] };
  const lines = linesOf([piece("a")], open, EN);
  expect(lines).toEqual([
    ...POINT.text.split("\n"),
    "The piece said:",
    ...first,
    "a · working · just now",
  ]);
  expect(lines.length).toBeLessThanOrEqual(MAX_BAND_LINES);
});

test("Given an open point and a said text that passes MAX_BAND_LINES alone, and a later short one, when linesOf reads them, then no said text shows, and not the later one either, and no header", () => {
  const open = {
    ...POINT,
    said: [Array.from({ length: 30 }, (_, index) => `long ${index}`).join("\n"), "short"],
  };
  expect(linesOf([piece("a")], open, EN)).toEqual([
    ...POINT.text.split("\n"),
    "a · working · just now",
  ]);
});

test("Given an open point whose text has more lines than MAX_BAND_LINES, when linesOf reads it, then every line of the point shows, whole, ahead of the pieces", () => {
  const long = Array.from({ length: MAX_BAND_LINES + 10 }, (_, index) => `line ${index}`);
  const lines = linesOf([piece("a")], { ...POINT, text: long.join("\n"), said: ["x"] }, EN);
  expect(lines).toEqual([...long, "a · working · just now"]);
});

test("Given an open point and six pieces, and then no open point and six pieces, when linesOf reads each, then the first gives the point's lines, five pieces', and \"+1 more\", and the second gives six, the pieces' alone", () => {
  const pieces = [1, 2, 3, 4, 5, 6].map((index) => piece(`p${index}`));
  const withPoint = linesOf(pieces, POINT, EN);
  const pointLines = POINT.text.split("\n").length;
  expect(withPoint).toHaveLength(pointLines + 6);
  expect(withPoint.slice(0, pointLines)).toEqual(POINT.text.split("\n"));
  expect(withPoint.at(-1)).toBe("+1 more");
  expect(linesOf(pieces, undefined, EN)).toHaveLength(6);
});

const SIX = [1, 2, 3, 4, 5, 6].map((index) => piece(`p${index}`));
const textOf = (count: number) =>
  Array.from({ length: count }, (_, index) => `text ${index}`).join("\n");

test("Given a point of four lines, six pieces, and a said text of nine lines, when linesOf reads them, then the 20 lines, the point's four, the header, the nine, the five pieces', and \"+1 more\", all show", () => {
  const lines = linesOf(SIX, { ...POINT, said: [textOf(9)] }, EN);
  expect(lines).toHaveLength(MAX_BAND_LINES);
  expect(lines).toContain("text 8");
});

test("Given a point of four lines, six pieces, and a said text of ten lines, when linesOf reads them, then the said text shows nowhere, as one line more passes MAX_BAND_LINES", () => {
  const lines = linesOf(SIX, { ...POINT, said: [textOf(10)] }, EN);
  expect(lines).toHaveLength(10);
  expect(lines.some((line) => line.startsWith("text"))).toBe(false);
});

test("Given one piece in each of the five stages, six pieces in all, and a said text, when linesOf reads them in Japanese, then each stage, the age, the left-out count, and the said header read in Japanese", () => {
  const stages: Stage[] = ["working", "settling", "asks-you", "restarting", "stopped"];
  const pieces = [
    ...stages.map((stage, index) => piece(`p${index}`, stage, 10 - index)),
    piece("p5"),
  ];
  const lines = linesOf(pieces, { ...POINT, said: ["x"] }, JA);
  expect(lines.slice(-6)).toEqual([
    "p2 · あなたの返事待ち · 8分",
    "p0 · 作業中 · 10分",
    "p1 · pair が対応中 · 9分",
    "p3 · やり直し中 · 7分",
    "p4 · 止まっています · 6分",
    "ほか1件",
  ]);
  expect(lines).toContain("作業側の発言:");
  expect(linesOf([piece("a")], undefined, JA)).toEqual(["a · 作業中 · たった今"]);
});
