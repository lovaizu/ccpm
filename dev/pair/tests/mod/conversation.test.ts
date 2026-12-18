// The cases of hooks/conversation.ts, run by `claude plugin test`.
import { expect, test } from "claude-code/testing";
import { calledOf } from "../../../../plugins/pair/hooks/conversation";
import { skillOf, worldOf } from "./world";

const FRONTMATTER = { frontmatter: {}, source: "plugin" } as const;

test('Given the skill "up" of the plugin "pair", when calledOf reads it, then it gives "up"', () => {
  expect(calledOf({ ...skillOf("up"), ...FRONTMATTER })).toBe("up");
});

test('Given the skill "pair:up" of the plugin "pair", when calledOf reads it, then it gives "up"', () => {
  expect(calledOf({ ...skillOf("pair:up"), ...FRONTMATTER })).toBe("up");
});

test('Given the skill "dn" of the plugin "pair", when calledOf reads it, then it gives "dn"', () => {
  expect(calledOf({ ...skillOf("dn"), ...FRONTMATTER })).toBe("dn");
});

test('Given the skill "up" of the plugin "rn", and a skill of pair that is neither up nor dn, when calledOf reads each, then it gives undefined for each', () => {
  expect(calledOf({ ...skillOf("up", "rn"), ...FRONTMATTER })).toBeUndefined();
  expect(calledOf({ ...skillOf("status"), ...FRONTMATTER })).toBeUndefined();
});

test("Given a conversation that never saw /pair:up, when isUp asks, then it gives false", async ($, on) => {
  const world = worldOf($, on);
  await $.session.start({ cwd: "/work", surface: "terminal", isInteractive: true });
  expect(world.agents).toEqual([]);
  expect(world.children).toEqual([]);
});

test('Given a conversation where markUp(true) ran, when isUp asks, then it gives true, and $.state.set was called with the mark and { lasts: "transcript" }', async ($, on) => {
  const world = worldOf($, on);
  await world.up();
  expect(world.states.filter((state) => state.key === "isUp")).toEqual([
    { key: "isUp", value: true, lasts: "transcript" },
  ]);
});

test("Given a conversation marked up where markUp(false) then ran, when isUp asks, then it gives false", async ($, on) => {
  const world = worldOf($, on);
  await world.up();
  await $.tool.run({ tool: "mcp__pair__stop" });
  expect(world.states.filter((state) => state.key === "isUp").map((state) => state.value)).toEqual([
    true,
    false,
  ]);
  await $.session.start({ cwd: "/work", surface: "terminal", isInteractive: true });
  expect(world.agents).toHaveLength(1);
});
