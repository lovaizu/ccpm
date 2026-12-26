import { expect, test } from "bun:test";
import { eventDataOf, isEventName } from "../../../../../plugins/spot/contract/events";
import { WrongMessage } from "../../../../../plugins/spot/contract/message";
import { thrown } from "../thrown";

const THREAD = { id: "c1", exchanges: [{ id: "c1", comment: "Why?", state: "waiting" }] } as const;
const SESSION = { isBusy: false, branch: "main" };
const READY = {
  threads: [THREAD],
  view: { seen: [], open: { kind: "thread", id: "c1" } },
  preferences: { scheme: "dark" },
  session: SESSION,
  version: "1.0.0",
};

test.each([
  ["ready", READY],
  ["session", SESSION],
  ["thread", THREAD],
  ["resolved", { id: "c1" }],
  ["part", { id: "c1", part: [{ id: 0 }] }],
  ["result", { id: "c1", result: { taken: true } }],
  ["changed", { path: "a.md" }],
] as const)(
  "Given the data of the event %s, when eventDataOf reads it, then it gives the data",
  (event, data) => {
    expect<unknown>(eventDataOf(event, data)).toEqual(data);
  },
);

const held = (event: string) =>
  `a "${event}" event must hold the data that spot's server tells with it`;

test.each([
  ["ready", { ...READY, version: undefined }, `${held("ready")}, not left out`],
  ["ready", { ...READY, view: undefined }, "a view must be a JSON object, not left out"],
  ["session", {}, 'a session must be a JSON object whose "isBusy" is true or false, not left out'],
  ["resolved", {}, `${held("resolved")}, not left out`],
  ["part", { part: 1 }, `${held("part")}, not left out`],
  ["result", { id: 1 }, `${held("result")}, not 1`],
  ["changed", [], `${held("changed")}, not []`],
] as const)(
  "Given wrong data of the event %s, such as %j, when eventDataOf reads it, then it refuses, naming what it must hold",
  (event, data, message) => {
    expect(thrown(() => eventDataOf(event, data))).toEqual({ type: WrongMessage, message });
  },
);

test("Given a thread with no exchanges, when eventDataOf reads it, then it refuses it", () => {
  expect(() => eventDataOf("thread", { id: "c1" })).toThrow(WrongMessage);
});

test("Given an event that the server tells, when isEventName reads its name, then it is one", () => {
  expect(isEventName("changed")).toBe(true);
});

test("Given a name that no event has, when isEventName reads it, then it is none", () => {
  expect(isEventName("toString")).toBe(false);
});
