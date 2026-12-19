// The cases of hooks/hold.ts, run by `bun test`.
import { expect, test } from "bun:test";
import { holdOf } from "../../../../plugins/pair/hooks/hold";
import type { Point } from "../../../../plugins/pair/hooks/kinds";
import { fakeEngine } from "./fake";

const POINT: Point = {
  id: "p1",
  piece: { repository: "o/r", branch: "feat-x" },
  text: "Merge?",
  said: [],
};

function scriptsOf(open: { point: Point | undefined }) {
  const troubles: string[] = [];
  const scripts = {
    openPoint: () => Promise.resolve(open.point),
    raiseTrouble: (text: string) => {
      troubles.push(text);
      return Promise.resolve();
    },
  };
  return { scripts, troubles };
}

async function begunHold() {
  const fake = fakeEngine();
  const open = { point: POINT as Point | undefined };
  const { scripts } = scriptsOf(open);
  const hold = holdOf(fake.engine, scripts);
  await hold.begin();
  return { open, hold };
}

test("Given no point open when a turn begins, when begin and then mayEnd run, then mayEnd says the turn may end", async () => {
  const fake = fakeEngine();
  const { scripts } = scriptsOf({ point: undefined });
  const hold = holdOf(fake.engine, scripts);
  await hold.begin();
  expect(await hold.mayEnd()).toEqual({ mayEnd: true });
});

test("Given a point open when a turn begins and still open when mayEnd runs, with notAnswer not called, when mayEnd runs, then it says the turn may not end and its reason holds the point's id, the command session say with --answers and that id, and the tool mcp__pair__not_answer", async () => {
  const fake = fakeEngine();
  const { scripts } = scriptsOf({ point: POINT });
  const hold = holdOf(fake.engine, scripts);
  await hold.begin();
  const may = await hold.mayEnd();
  expect(may.mayEnd).toBe(false);
  const why = may.mayEnd ? "" : may.why;
  expect(why).toContain("p1");
  expect(why).toContain("session say o/r feat-x --answers p1");
  expect(why).toContain("mcp__pair__not_answer");
});

test("Given a point open when a turn begins and closed when mayEnd runs, as the model gave the answer by session say, when mayEnd runs, then it says the turn may end", async () => {
  const { open, hold } = await begunHold();
  open.point = undefined;
  expect(await hold.mayEnd()).toEqual({ mayEnd: true });
});

test("Given a point open when a turn begins and notAnswer called in the turn, when mayEnd runs with the point still open, then it says the turn may end, and the point stays open", async () => {
  const fake = fakeEngine();
  const { scripts } = scriptsOf({ point: POINT });
  const hold = holdOf(fake.engine, scripts);
  await hold.begin();
  await hold.notAnswer();
  expect(await hold.mayEnd()).toEqual({ mayEnd: true });
  expect((await scripts.openPoint())?.id).toBe("p1");
});

test("Given a held turn that finish has ended, when the next turn begins with the point closed, then mayEnd says the turn may end, so that a hold never outlasts its turn", async () => {
  const { open, hold } = await begunHold();
  await hold.finish();
  open.point = undefined;
  await hold.begin();
  expect(await hold.mayEnd()).toEqual({ mayEnd: true });
});

test("Given a held turn and a reload of the mod between begin and mayEnd, when a fresh copy of the module runs mayEnd, then it still holds the turn, as the hold lies in $.state and not in the module", async () => {
  const fake = fakeEngine();
  const { scripts } = scriptsOf({ point: POINT });
  await holdOf(fake.engine, scripts).begin();
  const reloaded = holdOf(fake.engine, scripts);
  expect((await reloaded.mayEnd()).mayEnd).toBe(false);
});

test("Given the points script failing at openPoint, when begin runs and then mayEnd runs, then raiseTrouble is called once with the script's stderr and mayEnd says the turn may end, so that no failure holds a turn that the model can't free", async () => {
  const fake = fakeEngine();
  const { scripts, troubles } = scriptsOf({ point: POINT });
  scripts.openPoint = () => Promise.reject(new Error("points open said no"));
  const hold = holdOf(fake.engine, scripts);
  await hold.begin();
  expect(troubles).toHaveLength(1);
  expect(troubles[0]).toContain("points open said no");
  expect(await hold.mayEnd()).toEqual({ mayEnd: true });
});

test("Given a point open when a turn begins, and the points script failing at openPoint when mayEnd runs, when mayEnd runs, then raiseTrouble is called once with the script's stderr and mayEnd says the turn may end, so that no failure holds a turn that the model can't free", async () => {
  const fake = fakeEngine();
  const { scripts, troubles } = scriptsOf({ point: POINT });
  const hold = holdOf(fake.engine, scripts);
  await hold.begin();
  scripts.openPoint = () => Promise.reject(new Error("points open said no"));
  expect(await hold.mayEnd()).toEqual({ mayEnd: true });
  expect(troubles).toHaveLength(1);
  expect(troubles[0]).toContain("points open said no");
});
