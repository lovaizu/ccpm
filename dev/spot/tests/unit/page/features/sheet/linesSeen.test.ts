import { expect, test } from "bun:test";
import { cut, LINES_AROUND, rangeNow, withSeen } from "../../../../../src/features/sheet/linesSeen";

function pickedAt(line: number, lines: string[]) {
  const seen = lines.flatMap((text, index) =>
    Math.abs(line - index - 1) <= LINES_AROUND ? [`${index + 1}\t${cut(text)}`] : [],
  );
  return { start: line, end: line, seen: seen.join("\n") };
}

test.each([
  {
    given: "a line whose words now lie two lines up and one line down, with nothing around to tell",
    then: "it moves the smaller way",
    seen: ["one", "two", "three"],
    now: ["three", "2", "3", "three"],
    pick: 3,
    movesTo: 4,
  },
  {
    given: "a line of which a fix left only a blank line around it, at another number",
    then: "it stays at its number",
    seen: ["one", "", "three"],
    now: ["", "2", "3"],
    pick: 3,
    movesTo: 3,
  },
  {
    given: "a line that a fix deleted with those above it, more than are left before it",
    then: "it moves to the first line",
    seen: ["one", "two", "three", "four", "five", "six"],
    now: ["six"],
    pick: 3,
    movesTo: 1,
  },
  {
    given: "a line longer than a comment carries, which a fix moved down",
    then: "it moves with the line",
    seen: ["one", "two", "a".repeat(501)],
    now: ["1", "2", "3", "a".repeat(501)],
    pick: 3,
    movesTo: 4,
  },
  {
    given: "a line with nothing after it, right above which a fix added a line",
    then: "it moves with the line",
    seen: ["one", "two", "three", "four"],
    now: ["one", "two", "three", "new", "four"],
    pick: 4,
    movesTo: 5,
  },
  {
    given: "a line that its own work rewrote, and whose old words lie further down too",
    then: "it stays between the lines around it",
    seen: ["one", "two", "three", "four", "five", "six", "seven"],
    now: ["one", "two", "three", "4", "five", "six", "seven", "four"],
    pick: 4,
    movesTo: 4,
  },
])("Given $given, when its place now is taken, then $then", ({ seen, now, pick, movesTo }) => {
  const picked = pickedAt(pick, [...seen]);
  expect(rangeNow(picked, [...now])).toEqual({ ...picked, start: movesTo, end: movesTo });
});

test("Given a range, when its lines around are numbered, then those within reach of its ends are kept", () => {
  const lines = Array.from({ length: 12 }, (_, index) => `${index + 1}`);
  expect(withSeen({ start: 5, end: 6 }, lines)).toEqual({
    start: 5,
    end: 6,
    seen: "2\t2\n3\t3\n4\t4\n5\t5\n6\t6\n7\t7\n8\t8\n9\t9",
  });
});

test("Given a range on a diff's old side, when its lines around are numbered, then none are kept", () => {
  expect(withSeen({ start: 1, end: 1, side: "old" }, ["one"])).toEqual({
    start: 1,
    end: 1,
    side: "old",
  });
});
