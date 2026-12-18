// The cases of hooks/tools.ts, run by `bun test`.
import { expect, test } from "bun:test";
import { STOP_WAIT_MS, stop } from "../../../../plugins/pair/hooks/tools";
import { fakeEngine } from "./fake";

const CALL = { tool: "mcp__pair__stop", tool_use_id: "t1" };

/** What stop meets: whether an agent is busy, the notices that are open, and each stop of the feeds. */
function stoppingOf(state: { isBusy: boolean; open: string[] }) {
  const stops: string[] = [];
  const stopping = {
    handover: { isBusy: () => state.isBusy },
    scripts: { open: () => Promise.resolve(state.open.map((id) => ({ id, line: id }))) },
    stopRunning: () => {
      stops.push("stopped");
      return Promise.resolve();
    },
  };
  return { stopping, stops };
}

test("Given nothing busy and nothing open, when stop runs, then stopRunning is called once and the result says no notice was left open", async () => {
  const fake = fakeEngine();
  const { stopping, stops } = stoppingOf({ isBusy: false, open: [] });
  const result = await stop(fake.engine, CALL, stopping);
  expect(stops).toEqual(["stopped"]);
  expect(result.result).toContain("No notice was left open");
});

test("Given the agent busy and the clock at 0, when the clock advances 30 s and the agent ends, then stop resolves then, stopRunning is called, and the 30 s left of the wait are not waited", async () => {
  const fake = fakeEngine();
  const state = { isBusy: true, open: [] as string[] };
  const { stopping, stops } = stoppingOf(state);
  let result: unknown;
  void stop(fake.engine, CALL, stopping).then((done) => {
    result = done;
  });
  await fake.advance(30_000);
  expect(stops).toEqual([]);
  state.isBusy = false;
  await fake.advance(1000);
  expect(stops).toEqual(["stopped"]);
  expect(result).toBeDefined();
  expect(await fake.engine.clock.now()).toBeLessThan(STOP_WAIT_MS);
});

test("Given a notice that stays open, when the clock advances STOP_WAIT_MS (60000), then stopRunning is called and the result says how many notices were left open", async () => {
  const fake = fakeEngine();
  const { stopping, stops } = stoppingOf({ isBusy: false, open: ["a", "b"] });
  let result: { result?: unknown } | undefined;
  void stop(fake.engine, CALL, stopping).then((done) => {
    result = done;
  });
  await fake.advance(STOP_WAIT_MS - 1000);
  expect(stops).toEqual([]);
  await fake.advance(2000);
  expect(stops).toEqual(["stopped"]);
  expect(String(result?.result)).toContain("2 notice(s) were left open");
});

test("Given a stop that resolves, when its result is read, then the feeds were stopped before the result came, so that no process or timer outlives the turn", async () => {
  const fake = fakeEngine();
  const order: string[] = [];
  const { stopping } = stoppingOf({ isBusy: false, open: [] });
  const ending = {
    ...stopping,
    stopRunning: () => {
      order.push("stopRunning");
      return Promise.resolve();
    },
  };
  await stop(fake.engine, CALL, ending).then(() => order.push("result"));
  expect(order).toEqual(["stopRunning", "result"]);
});
