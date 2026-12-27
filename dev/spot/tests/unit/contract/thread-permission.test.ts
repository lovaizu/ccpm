import { expect, test } from "bun:test";
import * as v from "../../../../../plugins/spot/packages/valibot.js";
import { JsonObject, parsed, WrongMessage } from "../../../../../plugins/spot/contract/message";
import {
  Decision,
  permissionAnswerOf,
  PERMISSION,
  PermissionRequest,
  permittedOf,
} from "../../../../../plugins/spot/contract/thread";
import { thrown } from "../thrown";

const Permission = JsonObject(PERMISSION);

const ASKED = { request: "p1", tool: "Bash", input: { command: "touch made.txt" } };

test("Given allow, when it is read as a decision, then it is a decision", () => {
  expect(v.is(Decision, "allow")).toBe(true);
});

test("Given deny, when it is read as a decision, then it is a decision", () => {
  expect(v.is(Decision, "deny")).toBe(true);
});

test("Given ask, when it is read as a decision, then it is no decision", () => {
  expect(v.is(Decision, "ask")).toBe(false);
});

test("Given an open request, when it is read as a card, then it is a card", () => {
  expect(v.is(Permission, ASKED)).toBe(true);
});

test("Given a request that the page denied, when it is read as a card, then it is a card", () => {
  expect(v.is(Permission, { ...ASKED, decision: "deny", ended: true })).toBe(true);
});

test("Given a request settled elsewhere, ended with no decision, when it is read as a card, then it is a card", () => {
  expect(v.is(Permission, { ...ASKED, ended: true })).toBe(true);
});

test("Given a request whose decision is ask, when it is read as a card, then it is no card", () => {
  expect(v.is(Permission, { ...ASKED, decision: "ask", ended: true })).toBe(false);
});

test("Given a request whose ended is false, when it is read as a card, then it is no card", () => {
  expect(v.is(Permission, { ...ASKED, ended: false })).toBe(false);
});

test("Given a request with no id, when it is read as a card, then it is no card", () => {
  expect(v.is(Permission, { ...ASKED, request: "" })).toBe(false);
});

test("Given a request of no tool, when it is read as a card, then it is no card", () => {
  expect(v.is(Permission, { ...ASKED, tool: "" })).toBe(false);
});

test("Given a request whose input is a list, when it is read as a card, then it is no card", () => {
  expect(v.is(Permission, { ...ASKED, input: ["touch made.txt"] })).toBe(false);
});

test("Given a list, when it is read as a card, then it is no card", () => {
  expect(v.is(Permission, [ASKED])).toBe(false);
});

test("Given a request that the page decided, when it is read as a request, then it gives the request alone", () => {
  expect(parsed(PermissionRequest, { ...ASKED, decision: "allow", ended: true })).toEqual(ASKED);
});

test("Given the page's decision, when permittedOf reads it, then it gives the id, the request, and the decision", () => {
  const permitted = { id: "c1", request: "p1", decision: "deny" as const };
  expect(permittedOf(permitted)).toEqual(permitted);
});

test("Given the page's decision of ask, when permittedOf reads it, then it refuses, naming the decisions", () => {
  expect(thrown(() => permittedOf({ id: "c1", request: "p1", decision: "ask" }))).toEqual({
    type: WrongMessage,
    message: `a decision's "decision" must be "allow" or "deny", not "ask"`,
  });
});

test("Given the server's answer with a decision, when permissionAnswerOf reads it, then it gives the decision", () => {
  expect(permissionAnswerOf({ decision: "allow" })).toEqual({ decision: "allow" });
});

test("Given the server's answer of a request settled elsewhere, when permissionAnswerOf reads it, then it gives no decision", () => {
  expect(permissionAnswerOf({})).toEqual({});
});
