import { expect, test } from "bun:test";
import { rangeNow, withSeen } from "../../../../../src/features/sheet/linesSeen";

test("Given a long pick, when its lines seen are taken, then they're the three on each side of its first line and of its last alone", () => {
  const lines = Array.from({ length: 40 }, (_, index) => `line ${index + 1}`);
  expect(withSeen({ start: 5, end: 30 }, lines)).toEqual({
    start: 5,
    end: 30,
    seen: [2, 3, 4, 5, 6, 7, 8, 27, 28, 29, 30, 31, 32, 33]
      .map((number) => `${number}\tline ${number}`)
      .join("\n"),
  });
});

test("Given a line of 501 characters beside one of 500, when the lines seen are taken, then the longer alone is cut to 500, with a mark of the cut", () => {
  expect(withSeen({ start: 1, end: 1 }, ["a".repeat(501), "b".repeat(500)]).seen).toBe(
    `1\t${"a".repeat(500)}…\n2\t${"b".repeat(500)}`,
  );
});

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
  const picked = withSeen({ start: pick, end: pick }, [...seen]);
  expect(rangeNow(picked, [...now])).toEqual({ ...picked, start: movesTo, end: movesTo });
});
