// The cases of hooks/band.ts, run by `claude plugin test`.
import { expect, test } from "claude-code/testing";
import { linesOf } from "../../../../plugins/pair/hooks/band";
import type { PieceLine, Stage } from "../../../../plugins/pair/hooks/kinds";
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

test("Given no piece, when linesOf reads none, then it gives []", () => {
  expect(linesOf([], EN)).toEqual([]);
});

test('Given one piece "feat-x" working for 0 minutes, and then for 3, when linesOf reads it, then it gives ["feat-x · working · just now"] and ["feat-x · working · 3 min"]', () => {
  expect(linesOf([piece("feat-x", "working", 0)], EN)).toEqual(["feat-x · working · just now"]);
  expect(linesOf([piece("feat-x", "working", 3)], EN)).toEqual(["feat-x · working · 3 min"]);
});

test('Given one piece in each of the five stages, when linesOf reads them, then the words are "working", "pair is handling it", "waiting for your answer", "starting anew", and "stopped"', () => {
  const stages: Stage[] = ["working", "settling", "asks-you", "restarting", "stopped"];
  const lines = linesOf(
    stages.map((stage, index) => piece(`p${index}`, stage, 10 - index)),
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
    EN,
  );
  expect(lines).toHaveLength(5);
  expect(lines.some((line) => line.startsWith("+"))).toBe(false);
});

test('Given six pieces, and twelve pieces, when linesOf reads each, then it gives five lines and "+1 more", and five lines and "+7 more"', () => {
  const six = linesOf(
    [1, 2, 3, 4, 5, 6].map((index) => piece(`p${index}`)),
    EN,
  );
  expect(six).toHaveLength(6);
  expect(six.slice(0, 5).every((line) => line.includes(" · "))).toBe(true);
  expect(six.at(-1)).toBe("+1 more");
  const twelve = linesOf(
    Array.from({ length: 12 }, (_, index) => piece(`p${index}`)),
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
  const lines = linesOf(pieces, EN);
  expect(lines).toHaveLength(6);
  expect(lines.some((line) => line.startsWith("newest"))).toBe(false);
  expect(lines.at(-1)).toBe("+1 more");
});

test('Given a piece that runs on no computer, with no age and the progress "The export is built; CI of #34 failed on lint.", when linesOf reads it, then its line is its name, "stopped", and the progress, with no age', () => {
  expect(linesOf([STOPPED_ON_NO_COMPUTER], EN)).toEqual([
    "12-csv · stopped · The export is built; CI of #34 failed on lint.",
  ]);
});

test("Given a piece that runs on no computer and has no age, and one working for 5 minutes, when linesOf reads them, then the one that has an age comes first, as the age of the other counts as none", () => {
  const lines = linesOf([STOPPED_ON_NO_COMPUTER, piece("busy", "working", 5)], EN);
  expect(lines.map((line) => line.split(" · ")[0])).toEqual(["busy", "12-csv"]);
});

test('Given a piece that runs on no computer and asks you, with an age and no progress, when linesOf reads it, then its line is its name, "waiting for your answer", and its age', () => {
  const asking: PieceLine = {
    ...STOPPED_ON_NO_COMPUTER,
    stage: "asks-you",
    minutesInStage: 2,
    progress: null,
  };
  expect(linesOf([asking], EN)).toEqual(["12-csv · waiting for your answer · 2 min"]);
});

test("Given one piece in each of the five stages, six pieces in all, when linesOf reads them in Japanese, then each stage, the age, and the left-out count read in Japanese", () => {
  const stages: Stage[] = ["working", "settling", "asks-you", "restarting", "stopped"];
  const pieces = [
    ...stages.map((stage, index) => piece(`p${index}`, stage, 10 - index)),
    piece("p5"),
  ];
  const lines = linesOf(pieces, JA);
  expect(lines.slice(-6)).toEqual([
    "p2 · あなたの返事待ち · 8分",
    "p0 · 作業中 · 10分",
    "p1 · pair が対応中 · 9分",
    "p3 · やり直し中 · 7分",
    "p4 · 止まっています · 6分",
    "ほか1件",
  ]);
  expect(linesOf([piece("a")], JA)).toEqual(["a · 作業中 · たった今"]);
});
