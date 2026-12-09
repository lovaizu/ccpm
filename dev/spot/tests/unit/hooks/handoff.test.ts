import { expect, test } from "bun:test";
import { HANDOFF } from "../../../../../plugins/spot/hooks/handoff";

test("Given what Claude Code is told beside a prompt of the page, when it is read, then it asks to hand the work of a question or a change to one background subagent, marked by its kind, that tries a change and says what it didn't try, and to write each answer to the thread itself", () => {
  const parts = HANDOFF.split("\n\n");
  expect(parts.length).toBe(5);
  expect(parts[1]).toContain("run_in_background set to true");
  expect(parts[1]).toContain('"Question:"');
  expect(parts[1]).toContain('"Change:"');
  expect(parts[1]).toContain("what it tried and what it didn't");
  expect(parts[2]).toContain("AskUserQuestion");
  expect(parts[3]).toContain("one to three plain sentences");
});
