import { expect, test } from "bun:test";
import { HANDOFF } from "../../../../../plugins/spot/hooks/handoff";

test("Given what Claude Code is told beside a prompt of the page, when it is read, then it asks to hand the work of a question or a change to one background subagent, marked by its kind and given the comment as it came, its place in spot's words, that tries a change and says what it didn't try, to write each answer to the thread itself, and to ask a choice in the thread rather than by a card that holds the turn", () => {
  const parts = HANDOFF.split("\n\n");
  expect(parts.length).toBe(4);
  expect(parts[1]).toContain("run_in_background set to true");
  expect(parts[1]).toContain("as it came, word for word from the line spot starts it with");
  expect(parts[1]).toContain("Don't say in your own words where it is");
  expect(parts[1]).toContain('"Question:"');
  expect(parts[1]).toContain('"Change:"');
  expect(parts[1]).toContain("what it tried and what it didn't");
  expect(parts[2]).toContain("ask the choice in the thread in plain words");
  expect(parts[2]).toContain("Don't ask it by AskUserQuestion");
  expect(parts[3]).toContain("one to three plain sentences");
});
