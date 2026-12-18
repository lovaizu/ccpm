// The cases of hooks/handover.ts, run by `bun test`.
import { expect, test } from "bun:test";
import { handoverOf } from "../../../../plugins/pair/hooks/handover";
import type { AgentTurn } from "../../../../plugins/pair/hooks/kinds";

const notice = (id: string) => ({ id, line: `{"id":"${id}"}` });
const turn = (state: AgentTurn["state"], ends = 0): AgentTurn => ({ state, ends, said: "" });

function handoverWith(fails?: () => Error | undefined) {
  const words: string[][] = [];
  const scripts = {
    agentGive: (lines: string[]) => {
      const failure = fails?.();
      if (failure !== undefined) return Promise.reject(failure);
      words.push(lines);
      return Promise.resolve();
    },
  };
  return { handover: handoverOf(scripts), words };
}

test("Given a notice given, when no flush has run, then no word was given to the agent, and isBusy is true", () => {
  const { handover, words } = handoverWith();
  handover.give(notice("a"));
  expect(words).toEqual([]);
  expect(handover.isBusy()).toBe(true);
});

test("Given three notices held, when flush finds no turn running, then agentGive is called once with the three lines in the order they came, and flush resolves { isGiven: true }", async () => {
  const { handover, words } = handoverWith();
  for (const id of ["a", "b", "c"]) handover.give(notice(id));
  expect(await handover.flush(turn("ended"))).toEqual({ isGiven: true });
  expect(words).toEqual([[notice("a").line, notice("b").line, notice("c").line]]);
});

test("Given a notice held and no session of the agent, when flush runs, then the notice is given", async () => {
  const { handover, words } = handoverWith();
  handover.give(notice("a"));
  await handover.flush(turn("none"));
  expect(words).toHaveLength(1);
});

test("Given a notice held, when flush finds a turn running, then agentGive is not called and the notice stays held for the next flush", async () => {
  const { handover, words } = handoverWith();
  handover.give(notice("a"));
  expect(await handover.flush(turn("running"))).toEqual({ isGiven: true });
  expect(words).toEqual([]);
  await handover.flush(turn("ended", 1));
  expect(words).toEqual([[notice("a").line]]);
});

test("Given nothing held, when flush runs, then agentGive is not called", async () => {
  const { handover, words } = handoverWith();
  await handover.flush(turn("ended"));
  expect(words).toEqual([]);
});

test("Given a notice given while a turn runs, when the turn ends and flush runs, then the notice goes at that flush alone, once", async () => {
  const { handover, words } = handoverWith();
  handover.give(notice("a"));
  await handover.flush(turn("none"));
  handover.give(notice("b"));
  await handover.flush(turn("running"));
  await handover.flush(turn("ended", 1));
  await handover.flush(turn("ended", 1));
  expect(words).toEqual([[notice("a").line], [notice("b").line]]);
});

test("Given a give that fails with one notice sent before and two held, when flush runs, then it resolves { isGiven: false } with a why and leftIds of the notice sent before and each held one, and nothing stays held", async () => {
  let failure: Error | undefined;
  const { handover, words } = handoverWith(() => failure);
  handover.give(notice("a"));
  await handover.flush(turn("none"));
  failure = new Error("claude said no");
  handover.give(notice("b"));
  handover.give(notice("c"));
  const given = await handover.flush(turn("ended", 1));
  expect(given).toMatchObject({ isGiven: false, leftIds: ["a", "b", "c"] });
  expect(given.isGiven ? "" : given.why).toContain("claude said no");
  expect(handover.isBusy()).toBe(false);
  failure = undefined;
  await handover.flush(turn("ended", 1));
  expect(words).toHaveLength(1);
});

test("Given two notices held, when retry takes them, then each id is in retriedIds, the lines go at the next flush, and retriedIds still holds them after the end", async () => {
  const { handover, words } = handoverWith();
  handover.retry([notice("a"), notice("b")]);
  expect(handover.retriedIds()).toEqual(["a", "b"]);
  await handover.flush(turn("ended"));
  expect(words).toEqual([[notice("a").line, notice("b").line]]);
  handover.endedOf(turn("ended", 1));
  expect(handover.retriedIds()).toEqual(["a", "b"]);
});

test("Given notices sent into a turn that ended, when endedOf reads the end, then it gives the ids sent, with the text, and nothing for the same ends again", async () => {
  const { handover } = handoverWith();
  handover.give(notice("a"));
  handover.give(notice("b"));
  await handover.flush(turn("none"));
  expect(handover.endedOf({ state: "ended", ends: 1, said: "settled" })).toEqual({
    sentIds: ["a", "b"],
    isGone: false,
    said: "settled",
  });
  expect(handover.endedOf(turn("ended", 1))).toBeUndefined();
});

test("Given notices sent and a turn that still runs with the same ends, when endedOf reads it, then it gives undefined and isBusy stays true", async () => {
  const { handover } = handoverWith();
  handover.give(notice("a"));
  await handover.flush(turn("none"));
  expect(handover.endedOf(turn("running"))).toBeUndefined();
  expect(handover.isBusy()).toBe(true);
});

test("Given notices sent into a session that is gone, when endedOf reads it, then it gives the ids with isGone true once, and isBusy is false", async () => {
  const { handover } = handoverWith();
  handover.give(notice("a"));
  await handover.flush(turn("none"));
  expect(handover.endedOf(turn("gone"))).toEqual({ sentIds: ["a"], isGone: true, said: "" });
  expect(handover.endedOf(turn("gone"))).toBeUndefined();
  expect(handover.isBusy()).toBe(false);
});

test("Given no notice held or sent, when isBusy asks, then it is false; and it is true from the first held notice until the end that follows its send", async () => {
  const { handover } = handoverWith();
  expect(handover.isBusy()).toBe(false);
  handover.give(notice("a"));
  expect(handover.isBusy()).toBe(true);
  await handover.flush(turn("none"));
  expect(handover.isBusy()).toBe(true);
  handover.endedOf(turn("ended", 1));
  expect(handover.isBusy()).toBe(false);
});
