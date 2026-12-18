// The cases of hooks/band.ts, run by `claude plugin test`.
import { expect, test } from "claude-code/testing";
import { linesOf } from "../../../../plugins/pair/hooks/band";
import type { PieceLine, Point, Stage } from "../../../../plugins/pair/hooks/kinds";

const piece = (name: string, stage: Stage = "working", minutesInStage = 0): PieceLine => ({
  name,
  stage,
  minutesInStage,
});
const POINT: Point = {
  id: "p1",
  piece: { repository: "o/r", branch: "feat-x" },
  text: "Merge the pull request?\n1. Yes\n2. No\nI recommend 1, as it is ready.",
  said: [],
};

test("Given no piece, when linesOf reads none, then it gives []", () => {
  expect(linesOf([], undefined)).toEqual([]);
});

test('Given one piece "feat-x" working for 0 minutes, and then for 3, when linesOf reads it, then it gives ["feat-x · working · just now"] and ["feat-x · working · 3 min"]', () => {
  expect(linesOf([piece("feat-x", "working", 0)], undefined)).toEqual([
    "feat-x · working · just now",
  ]);
  expect(linesOf([piece("feat-x", "working", 3)], undefined)).toEqual(["feat-x · working · 3 min"]);
});

test('Given one piece in each of the five stages, when linesOf reads them, then the words are "working", "pair is on it", "asks you", "starting anew", and "stopped"', () => {
  const stages: Stage[] = ["working", "settling", "asks-you", "restarting", "stopped"];
  const lines = linesOf(
    stages.map((stage, index) => piece(`p${index}`, stage, 10 - index)),
    undefined,
  );
  const words = stages.map((stage) =>
    lines.find((line) => line.startsWith(`p${stages.indexOf(stage)} `)),
  );
  expect(words.map((line) => line?.split(" · ")[1])).toEqual([
    "working",
    "pair is on it",
    "asks you",
    "starting anew",
    "stopped",
  ]);
});

test('Given five pieces, when linesOf reads them, then it gives five lines and no "+N more"', () => {
  const lines = linesOf(
    [1, 2, 3, 4, 5].map((index) => piece(`p${index}`)),
    undefined,
  );
  expect(lines).toHaveLength(5);
  expect(lines.some((line) => line.includes("more"))).toBe(false);
});

test('Given six pieces, and twelve pieces, when linesOf reads each, then it gives five lines and "+1 more", and five lines and "+7 more"', () => {
  const six = linesOf(
    [1, 2, 3, 4, 5, 6].map((index) => piece(`p${index}`)),
    undefined,
  );
  expect(six).toHaveLength(6);
  expect(six.slice(0, 5).every((line) => line.includes(" · "))).toBe(true);
  expect(six.at(-1)).toBe("+1 more");
  const twelve = linesOf(
    Array.from({ length: 12 }, (_, index) => piece(`p${index}`)),
    undefined,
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
  const lines = linesOf(pieces, undefined);
  expect(lines).toHaveLength(6);
  expect(lines.some((line) => line.startsWith("newest"))).toBe(false);
  expect(lines.at(-1)).toBe("+1 more");
});

test("Given an open point whose text starts with a question and goes on with options, and two pieces, when linesOf reads them, then the first line holds the question's first line and says the point waits on the user, and no other line of the text, and the pieces' lines follow", () => {
  const lines = linesOf([piece("a"), piece("b")], POINT);
  expect(lines[0]).toBe("Merge the pull request? · waits on you");
  expect(lines.join("\n")).not.toContain("1. Yes");
  expect(lines.slice(1)).toEqual(["a · working · just now", "b · working · just now"]);
});

test("Given an open point and six pieces, and then no open point and six pieces, when linesOf reads each, then the first gives seven lines, the point's, five pieces', and \"+1 more\", and the second gives six, with no line for a point", () => {
  const pieces = [1, 2, 3, 4, 5, 6].map((index) => piece(`p${index}`));
  const withPoint = linesOf(pieces, POINT);
  expect(withPoint).toHaveLength(7);
  expect(withPoint[0]).toContain("waits on you");
  expect(withPoint.at(-1)).toBe("+1 more");
  const without = linesOf(pieces, undefined);
  expect(without).toHaveLength(6);
  expect(without.some((line) => line.includes("waits on you"))).toBe(false);
});
