import { expect, test } from "bun:test";
import { Changes, isChange } from "../../../../../plugins/spot/hooks/changes";

test("Given an Agent call described as a change, when it is read, then it asks for a change", () => {
  expect(isChange("Change: say 42 on line 3")).toBe(true);
});

test("Given an Agent call described as a question, when it is read, then it asks for no change", () => {
  expect(isChange("Question: why 41")).toBe(false);
});

test("Given no change running, when a change comes, then it runs", () => {
  expect(new Changes<string>().runOrHold("first")).toBe(true);
});

test("Given a change running, when another comes, then it is held", () => {
  const changes = new Changes<string>();
  changes.runOrHold("first");
  expect(changes.runOrHold("second")).toBe(false);
});

test("Given two changes held behind one running, when the running one ends three times, then the held ones go in the order they came, then none", () => {
  const changes = new Changes<string>();
  changes.runOrHold("first");
  changes.runOrHold("second");
  changes.runOrHold("third");
  expect([changes.next(), changes.next(), changes.next()]).toEqual(["second", "third", undefined]);
});

test("Given the last held change ended, when a change comes, then it runs", () => {
  const changes = new Changes<string>();
  changes.runOrHold("first");
  changes.next();
  expect(changes.runOrHold("second")).toBe(true);
});

test("Given a change whose subagent started, when its subagent and another are asked of, then only its subagent runs it", () => {
  const changes = new Changes<string>();
  changes.runOrHold("first");
  changes.started("a1");
  expect([changes.isRunning("a1"), changes.isRunning("a2")]).toEqual([true, false]);
});

test("Given a change whose subagent started, when the change ends, then its subagent no longer runs one", () => {
  const changes = new Changes<string>();
  changes.runOrHold("first");
  changes.started("a1");
  changes.next();
  expect(changes.isRunning("a1")).toBe(false);
});

test("Given three changes held behind one running, when the second held is dropped, then it is given, and the others go in the order they came", () => {
  const changes = new Changes<string>();
  changes.runOrHold("first");
  changes.runOrHold("second");
  changes.runOrHold("third");
  changes.runOrHold("fourth");
  const dropped = changes.drop((change) => change === "third");
  expect([dropped, changes.next(), changes.next(), changes.next()]).toEqual([
    ["third"],
    "second",
    "fourth",
    undefined,
  ]);
});

test("Given a change running and none held, when the running one is picked to drop, then none is given and it still runs", () => {
  const changes = new Changes<string>();
  changes.runOrHold("first");
  changes.started("a1");
  expect([changes.drop((change) => change === "first"), changes.isRunning("a1")]).toEqual([
    [],
    true,
  ]);
});
