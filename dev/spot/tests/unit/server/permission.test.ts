import { expect, test } from "bun:test";
import { isDecision, isPermission } from "../../../../../plugins/spot/server/permission";

const ASKED = { request: "p1", tool: "Bash", input: { command: "touch made.txt" } };

test("Given allow, when isDecision reads it, then it is a decision", () => {
  expect(isDecision("allow")).toBe(true);
});

test("Given deny, when isDecision reads it, then it is a decision", () => {
  expect(isDecision("deny")).toBe(true);
});

test("Given ask, when isDecision reads it, then it is no decision", () => {
  expect(isDecision("ask")).toBe(false);
});

test("Given an open request, when isPermission reads it, then it is a card", () => {
  expect(isPermission(ASKED)).toBe(true);
});

test("Given a request that the page denied, when isPermission reads it, then it is a card", () => {
  expect(isPermission({ ...ASKED, decision: "deny", ended: true })).toBe(true);
});

test("Given a request settled elsewhere, ended with no decision, when isPermission reads it, then it is a card", () => {
  expect(isPermission({ ...ASKED, ended: true })).toBe(true);
});

test("Given a request whose decision is ask, when isPermission reads it, then it is no card", () => {
  expect(isPermission({ ...ASKED, decision: "ask", ended: true })).toBe(false);
});

test("Given a request whose ended is false, when isPermission reads it, then it is no card", () => {
  expect(isPermission({ ...ASKED, ended: false })).toBe(false);
});

test("Given a request with no id, when isPermission reads it, then it is no card", () => {
  expect(isPermission({ ...ASKED, request: "" })).toBe(false);
});

test("Given a request of no tool, when isPermission reads it, then it is no card", () => {
  expect(isPermission({ ...ASKED, tool: "" })).toBe(false);
});

test("Given a request whose input is a list, when isPermission reads it, then it is no card", () => {
  expect(isPermission({ ...ASKED, input: ["touch made.txt"] })).toBe(false);
});

test("Given a list, when isPermission reads it, then it is no card", () => {
  expect(isPermission([ASKED])).toBe(false);
});
