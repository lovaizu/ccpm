import { expect, test } from "bun:test";
import { withSeen } from "../../../../../src/features/sheet/linesSeen";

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
