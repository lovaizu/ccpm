import { expect, test } from "bun:test";
import * as v from "../../../../../plugins/spot/packages/valibot.js";
import { JsonObject, parsed } from "../../../../../plugins/spot/server/message";
import {
  Decision,
  PERMISSION,
  PermissionRequest,
} from "../../../../../plugins/spot/server/permission";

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
