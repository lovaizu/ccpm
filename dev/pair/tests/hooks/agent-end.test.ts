// The cases of hooks/agent-end.ts, run by `bun test`.
import { expect, test } from "bun:test";
import { lookAtAgent, takeEnd } from "../../../../plugins/pair/hooks/agent-end";
import type { Ended, Given } from "../../../../plugins/pair/hooks/handover";
import type { AgentTurn } from "../../../../plugins/pair/hooks/kinds";
import { fakeEngine } from "./fake";

const notice = (id: string) => ({ id, line: `{"id":"${id}"}` });
const SETTLED: Ended = { sentIds: ["a", "b"], isGone: false };

function partsOf(options: {
  retried?: string[];
  open?: string[];
  ended?: Ended;
  turn?: AgentTurn;
}) {
  const retries: string[][] = [];
  const raised: string[][] = [];
  const troubles: string[] = [];
  const flushed: AgentTurn[] = [];
  const state = {
    given: { isGiven: true } as Given,
    open: options.open ?? [],
    turn: options.turn ?? { state: "ended", ends: 1 },
  };
  const handover = {
    give: () => undefined,
    retry: (notices: { id: string }[]) => void retries.push(notices.map((each) => each.id)),
    flush: (turn: AgentTurn) => {
      flushed.push(turn);
      return Promise.resolve(state.given);
    },
    endedOf: () => options.ended,
    retriedIds: () => options.retried ?? [],
    isBusy: () => false,
  };
  const scripts = {
    open: () => Promise.resolve(state.open.map(notice)),
    agentTurn: () => Promise.resolve(state.turn),
    raiseOpen: (ids: string[]) => {
      raised.push(ids);
      return Promise.resolve();
    },
    raiseTrouble: (text: string) => {
      troubles.push(text);
      return Promise.resolve();
    },
  };
  return { handover, scripts, state, retries, raised, troubles, flushed };
}

const takeOf = (parts: ReturnType<typeof partsOf>, ended: Ended) =>
  takeEnd(fakeEngine().engine, ended, parts.handover, parts.scripts);

test("Given an end that left no sent notice open, when takeEnd reads it, then nothing is retried or raised", async () => {
  const parts = partsOf({ open: [] });
  await takeOf(parts, SETTLED);
  expect(parts.retries).toEqual([]);
  expect(parts.raised).toEqual([]);
  expect(parts.troubles).toEqual([]);
});

test("Given an end that left a sent notice open that was never retried, when takeEnd reads it, then handover.retry takes that notice once and nothing is raised", async () => {
  const parts = partsOf({ open: ["a"] });
  await takeOf(parts, SETTLED);
  expect(parts.retries).toEqual([["a"]]);
  expect(parts.raised).toEqual([]);
});

test("Given an end that left a retried notice open and another not retried, when takeEnd reads it, then raiseOpen gets the retried id alone and the other is retried", async () => {
  const parts = partsOf({ open: ["a", "b"], retried: ["a"] });
  await takeOf(parts, SETTLED);
  expect(parts.raised).toEqual([["a"]]);
  expect(parts.retries).toEqual([["b"]]);
});

test("Given an open notice that was never sent to the agent, when takeEnd reads an end, then that notice is neither retried nor raised", async () => {
  const parts = partsOf({ open: ["a", "z"] });
  await takeOf(parts, SETTLED);
  expect(parts.retries).toEqual([["a"]]);
  expect(parts.raised).toEqual([]);
});

test("Given a gone session with two sent notices, one of them open, when takeEnd reads it, then raiseOpen gets that id at once and one trouble point is raised, and nothing is retried", async () => {
  const parts = partsOf({ open: ["a"], retried: [] });
  await takeOf(parts, { sentIds: ["a", "b"], isGone: true });
  expect(parts.raised).toEqual([["a"]]);
  expect(parts.retries).toEqual([]);
  expect(parts.troubles).toHaveLength(1);
  expect(parts.troubles[0]).toContain("gone");
});

test('Given the language setting "Japanese" and a gone session with an open notice, when takeEnd reads it, then the trouble point reads in Japanese', async () => {
  const fake = fakeEngine();
  fake.language = "Japanese";
  const parts = partsOf({ open: ["a"], retried: [] });
  await takeEnd(fake.engine, { sentIds: ["a"], isGone: true }, parts.handover, parts.scripts);
  expect(parts.troubles).toEqual([
    "通知担当のセッションが消えたため、それまでに渡した通知は片づけられていません。",
  ]);
});

test("Given a gone session whose sent notices are all settled, when takeEnd reads it, then no trouble point is raised", async () => {
  const parts = partsOf({ open: [] });
  await takeOf(parts, { sentIds: ["a"], isGone: true });
  expect(parts.raised).toEqual([]);
  expect(parts.troubles).toEqual([]);
});

test("Given scripts.open rejecting, when takeEnd reads an end, then one trouble point is raised with the script's message", async () => {
  const parts = partsOf({});
  parts.scripts.open = () => Promise.reject(new Error("notice list said no"));
  await takeOf(parts, SETTLED);
  expect(parts.troubles).toHaveLength(1);
  expect(parts.troubles[0]).toContain("notice list said no");
});

test("Given scripts.open and raiseTrouble both rejecting, when takeEnd reads an end, then the engine says it in a toast, and takeEnd resolves", async () => {
  const fake = fakeEngine();
  const parts = partsOf({});
  parts.scripts.open = () => Promise.reject(new Error("notice list said no"));
  parts.scripts.raiseTrouble = () => Promise.reject(new Error("trouble said no"));
  await takeEnd(fake.engine, SETTLED, parts.handover, parts.scripts);
  expect(fake.toasts).toHaveLength(1);
  expect(fake.toasts[0]).toContain("trouble said no");
});

test("Given a turn with no new end, when lookAtAgent runs, then handover.flush gets that turn and no end is taken", async () => {
  const fake = fakeEngine();
  const turn: AgentTurn = { state: "running", ends: 0 };
  const parts = partsOf({ turn });
  await lookAtAgent(fake.engine, parts.handover, parts.scripts);
  expect(parts.flushed).toEqual([turn]);
  expect(parts.retries).toEqual([]);
});

test("Given a turn that ended with a sent notice open, when lookAtAgent runs, then the end is taken before the flush, so that the retried notice goes in the same look", async () => {
  const fake = fakeEngine();
  const order: string[] = [];
  const parts = partsOf({ open: ["a"], ended: SETTLED });
  const retry = parts.handover.retry;
  parts.handover.retry = (notices) => {
    order.push("retry");
    retry(notices);
  };
  const flush = parts.handover.flush;
  parts.handover.flush = (turn) => {
    order.push("flush");
    return flush(turn);
  };
  await lookAtAgent(fake.engine, parts.handover, parts.scripts);
  expect(order).toEqual(["retry", "flush"]);
});

test("Given a flush that fails, when lookAtAgent runs, then raiseOpen gets leftIds and one trouble point holds the reason", async () => {
  const parts = partsOf({});
  parts.state.given = { isGiven: false, why: "claude said no", leftIds: ["a", "b"] };
  await lookAtAgent(fakeEngine().engine, parts.handover, parts.scripts);
  expect(parts.raised).toEqual([["a", "b"]]);
  expect(parts.troubles).toHaveLength(1);
  expect(parts.troubles[0]).toContain("claude said no");
});

test("Given a look that is still running, when lookAtAgent is called again, then the second asks nothing of the script", async () => {
  const fake = fakeEngine();
  const parts = partsOf({});
  let asked = 0;
  let release: () => void = () => undefined;
  parts.scripts.agentTurn = () => {
    asked += 1;
    return new Promise((resolve) => {
      release = () => resolve({ state: "running", ends: 0 });
    });
  };
  const first = lookAtAgent(fake.engine, parts.handover, parts.scripts);
  await lookAtAgent(fake.engine, parts.handover, parts.scripts);
  expect(asked).toBe(1);
  release();
  await first;
});

test("Given scripts.agentTurn rejecting, when lookAtAgent runs, then it rejects with the script's message, so that the timer's guard says it once", async () => {
  const parts = partsOf({});
  parts.scripts.agentTurn = () => Promise.reject(new Error("turn said no"));
  await expect(lookAtAgent(fakeEngine().engine, parts.handover, parts.scripts)).rejects.toThrow(
    "turn said no",
  );
});
