import { expect, test } from "bun:test";
import { addressOf, judgmentOf, startResultOf } from "../../../../../plugins/spot/hooks/sandbox";
import { thrown } from "../thrown";

const URL = "http://127.0.0.1:7612/#token=PM0mWATtMWrk8ORqrghs0A";
const REFUSAL =
  'spot: SANDBOX_NAME must be the name of the Docker Sandbox (sbx) that this session runs in, of letters, digits, "_", ".", and "-", or unset outside one, not ';

test("Given SANDBOX_NAME unset, when spot judges where the session runs, then it is outside sbx", () => {
  expect(judgmentOf(undefined)).toEqual({ isInsideSbx: false });
});

test("Given SANDBOX_NAME set to lovaizu, when spot judges where the session runs, then it is inside sbx with the name", () => {
  expect(judgmentOf("lovaizu")).toEqual({ isInsideSbx: true, sandboxName: "lovaizu" });
});

test("Given SANDBOX_NAME set to a value with a space, when spot judges where the session runs, then it refuses, naming the value as JSON", () => {
  expect(thrown(() => judgmentOf("a b"))).toEqual({ type: Error, message: `${REFUSAL}"a b"` });
});

test("Given SANDBOX_NAME set to the empty value, when spot judges where the session runs, then it refuses, naming the empty value", () => {
  expect(thrown(() => judgmentOf(""))).toEqual({ type: Error, message: `${REFUSAL}""` });
});

test("Given an Address setting, when the address is picked inside sbx, then it is the setting", () => {
  expect(addressOf({ isInsideSbx: true, sandboxName: "s" }, "10.0.0.2")).toBe("10.0.0.2");
});

test("Given no setting, when the address is picked inside sbx, then it is 0.0.0.0", () => {
  expect(addressOf({ isInsideSbx: true, sandboxName: "s" }, "")).toBe("0.0.0.0");
});

test("Given no setting, when the address is picked outside sbx, then it is 127.0.0.1", () => {
  expect(addressOf({ isInsideSbx: false }, "")).toBe("127.0.0.1");
});

test("Given outside sbx, when /spot:up's answer is made, then it gives what spot found and the URL alone", () => {
  expect(startResultOf({ isInsideSbx: false }, URL, true)).toBe(
    `spot found SANDBOX_NAME unset, so this session runs outside a Docker Sandbox (sbx). Open ${URL}`,
  );
});

test("Given inside sbx with the port published, when /spot:up's answer is made, then it gives what spot found, the published port and the URL", () => {
  expect(startResultOf({ isInsideSbx: true, sandboxName: "lovaizu" }, URL, true)).toBe(
    `spot found SANDBOX_NAME set to lovaizu, so this session runs inside the Docker Sandbox (sbx) lovaizu, whose port 7612 is published to the host. Open ${URL}`,
  );
});

test("Given inside sbx with the port not published, when /spot:up's answer is made, then it gives what spot found, the command that publishes the port, then the URL", () => {
  expect(startResultOf({ isInsideSbx: true, sandboxName: "lovaizu" }, URL, false)).toBe(
    `spot found SANDBOX_NAME set to lovaizu, so this session runs inside the Docker Sandbox (sbx) lovaizu. On the host, run:\n\nsbx port publish lovaizu 7612:7612\n\nThen open ${URL}`,
  );
});
