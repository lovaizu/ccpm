import { expect, test } from "bun:test";
import {
  listenAddressOf,
  sandboxOf,
  startResultOf,
} from "../../../../../../plugins/spot/hooks/domain/sandbox";
import { thrown } from "../../thrown";

const URL = "http://127.0.0.1:7612/#token=PM0mWATtMWrk8ORqrghs0A";
const INSIDE =
  "spot found SANDBOX_NAME set to lovaizu, so this session runs inside the Docker Sandbox (sbx) lovaizu";
const ONE_ADDRESS = (address: string, url: string) =>
  `${INSIDE}, and its server listens on ${address} alone, as SPOT_ADDRESS sets it. The host's browser opens the page through a port published to the host only where the server listens on every address of the sandbox, 0.0.0.0 or ::. To open the page from the host, run /spot:dn, remove SPOT_ADDRESS from the env of your Claude Code settings or set it to 0.0.0.0, then start a new session and run /spot:up. Inside the sandbox, open ${url}`;
const REFUSAL =
  'spot: SANDBOX_NAME must be the name of the Docker Sandbox (sbx) that this session runs in, of letters, digits, "_", ".", and "-", or unset outside one, not ';

test("US11. Given SANDBOX_NAME unset, when spot judges where the session runs, then it is outside sbx", () => {
  expect(sandboxOf(undefined)).toEqual({ isInsideSbx: false });
});

test("US11. Given SANDBOX_NAME set to lovaizu, when spot judges where the session runs, then it is inside sbx with the name", () => {
  expect(sandboxOf("lovaizu")).toEqual({ isInsideSbx: true, sandboxName: "lovaizu" });
});

test("US11. Given SANDBOX_NAME set to a value with a space, when spot judges where the session runs, then it refuses, naming the value as JSON", () => {
  expect(thrown(() => sandboxOf("a b"))).toEqual({ type: Error, message: `${REFUSAL}"a b"` });
});

test("US11. Given SANDBOX_NAME set to the empty value, when spot judges where the session runs, then it refuses, naming the empty value", () => {
  expect(thrown(() => sandboxOf(""))).toEqual({ type: Error, message: `${REFUSAL}""` });
});

test("US11. Given an Address setting, when the address is picked inside sbx, then it is the setting", () => {
  expect(listenAddressOf({ isInsideSbx: true, sandboxName: "s" }, "10.0.0.2")).toBe("10.0.0.2");
});

test("US11. Given no setting, when the address is picked inside sbx, then it is 0.0.0.0", () => {
  expect(listenAddressOf({ isInsideSbx: true, sandboxName: "s" }, "")).toBe("0.0.0.0");
});

test("US11. Given no setting, when the address is picked outside sbx, then it is 127.0.0.1", () => {
  expect(listenAddressOf({ isInsideSbx: false }, "")).toBe("127.0.0.1");
});

test("Given outside sbx, when /spot:up's answer is made, then it gives what spot found and the URL alone", () => {
  expect(startResultOf({ isInsideSbx: false }, "127.0.0.1", URL, true)).toBe(
    `spot found SANDBOX_NAME unset, so this session runs outside a Docker Sandbox (sbx). Open ${URL}`,
  );
});

test("Given inside sbx with the port published, when /spot:up's answer is made, then it gives what spot found, the published port and the URL", () => {
  expect(startResultOf({ isInsideSbx: true, sandboxName: "lovaizu" }, "0.0.0.0", URL, true)).toBe(
    `spot found SANDBOX_NAME set to lovaizu, so this session runs inside the Docker Sandbox (sbx) lovaizu, whose port 7612 is published to the host. Open ${URL}`,
  );
});

test("Given inside sbx with a port outside 7531 to 7540 not published, when /spot:up's answer is made, then it gives what spot found, the command that publishes that port, then the URL", () => {
  expect(startResultOf({ isInsideSbx: true, sandboxName: "lovaizu" }, "0.0.0.0", URL, false)).toBe(
    `spot found SANDBOX_NAME set to lovaizu, so this session runs inside the Docker Sandbox (sbx) lovaizu. On the host, run:\n\nsbx port publish lovaizu 7612:7612\n\nThen open ${URL}`,
  );
});

test("Given inside sbx with the server on every IPv6 address and a port outside 7531 to 7540 not published, when /spot:up's answer is made, then it gives the command that publishes the port, then the URL", () => {
  expect(startResultOf({ isInsideSbx: true, sandboxName: "lovaizu" }, "::", URL, false)).toBe(
    `${INSIDE}. On the host, run:\n\nsbx port publish lovaizu 7612:7612\n\nThen open ${URL}`,
  );
});

const RANGE_PUBLISHED =
  "sbx port publish lovaizu 7531:7531 7532:7532 7533:7533 7534:7534 7535:7535 7536:7536 7537:7537 7538:7538 7539:7539 7540:7540";
const inRange = (url: string) =>
  `${INSIDE}. On the host, run this once, as it publishes ports 7531 to 7540, where spot's pages in this sandbox listen:\n\n${RANGE_PUBLISHED}\n\nThen open ${url}`;

test("Given inside sbx with port 7531 not published, when /spot:up's answer is made, then it gives the command that publishes 7531 to 7540, each its own spec, then the URL", () => {
  const url = "http://127.0.0.1:7531/#token=PM0mWATtMWrk8ORqrghs0A";
  expect(startResultOf({ isInsideSbx: true, sandboxName: "lovaizu" }, "0.0.0.0", url, false)).toBe(
    inRange(url),
  );
});

test("Given inside sbx with port 7540 not published, when /spot:up's answer is made, then it gives the command that publishes 7531 to 7540, then the URL", () => {
  const url = "http://127.0.0.1:7540/#token=PM0mWATtMWrk8ORqrghs0A";
  expect(startResultOf({ isInsideSbx: true, sandboxName: "lovaizu" }, "0.0.0.0", url, false)).toBe(
    inRange(url),
  );
});

test("Given inside sbx with port 7530 not published, when /spot:up's answer is made, then it gives the command that publishes 7530 alone, then the URL", () => {
  const url = "http://127.0.0.1:7530/#token=PM0mWATtMWrk8ORqrghs0A";
  expect(startResultOf({ isInsideSbx: true, sandboxName: "lovaizu" }, "0.0.0.0", url, false)).toBe(
    `${INSIDE}. On the host, run:\n\nsbx port publish lovaizu 7530:7530\n\nThen open ${url}`,
  );
});

test("Given inside sbx with port 7541 not published, when /spot:up's answer is made, then it gives the command that publishes 7541 alone, then the URL", () => {
  const url = "http://127.0.0.1:7541/#token=PM0mWATtMWrk8ORqrghs0A";
  expect(startResultOf({ isInsideSbx: true, sandboxName: "lovaizu" }, "0.0.0.0", url, false)).toBe(
    `${INSIDE}. On the host, run:\n\nsbx port publish lovaizu 7541:7541\n\nThen open ${url}`,
  );
});

test("Given inside sbx with the server on 127.0.0.1, when /spot:up's answer is made, then it gives no command that publishes the port, but why the host's browser can't open the page, what to do, and the URL", () => {
  expect(
    startResultOf({ isInsideSbx: true, sandboxName: "lovaizu" }, "127.0.0.1", URL, false),
  ).toBe(ONE_ADDRESS("127.0.0.1", URL));
});

test("Given inside sbx with the server on ::1, when /spot:up's answer is made, then it gives why the host's browser can't open the page, what to do, and the URL", () => {
  const url = "http://[::1]:7612/#token=PM0mWATtMWrk8ORqrghs0A";
  expect(startResultOf({ isInsideSbx: true, sandboxName: "lovaizu" }, "::1", url, false)).toBe(
    ONE_ADDRESS("::1", url),
  );
});

test("Given inside sbx with the server on the sandbox's own address and the port published, when /spot:up's answer is made, then it gives why the host's browser can't open the page, what to do, and the URL", () => {
  const url = "http://172.17.0.1:7612/#token=PM0mWATtMWrk8ORqrghs0A";
  expect(
    startResultOf({ isInsideSbx: true, sandboxName: "lovaizu" }, "172.17.0.1", url, true),
  ).toBe(ONE_ADDRESS("172.17.0.1", url));
});
