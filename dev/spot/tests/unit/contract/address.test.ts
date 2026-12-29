import { expect, test } from "bun:test";
import {
  isEveryAddress,
  isToken,
  newToken,
  portsToTry,
  proofOf,
  TOKEN_HEADER,
  tokenFragmentOf,
  tokenIn,
} from "../../../../../plugins/spot/contract/address";

test("Given 0.0.0.0, when spot tells whether it is every address, then it is", () => {
  expect(isEveryAddress("0.0.0.0")).toBe(true);
});

test("Given ::, when spot tells whether it is every address, then it is", () => {
  expect(isEveryAddress("::")).toBe(true);
});

test("Given 127.0.0.1, ::1, and an address of one interface, when spot tells whether each is every address, then none is", () => {
  expect(["127.0.0.1", "::1", "172.17.0.1"].map(isEveryAddress)).toEqual([false, false, false]);
});

test("Given no fixed port, when spot lists the ports to try, then they are 7531 to 7540 in turn, then 0 for a free port that the system gives, so that a sandbox's user publishes them once for every page, and a page still starts where all are in use", () => {
  expect(portsToTry(undefined)).toEqual([
    7531, 7532, 7533, 7534, 7535, 7536, 7537, 7538, 7539, 7540, 0,
  ]);
});

test("Given a fixed port, when spot lists the ports to try, then it is that port alone", () => {
  expect(portsToTry(4100)).toEqual([4100]);
});

test("Given a token, when the probe's proof is asked, then it is the token's SHA-256 digest in lowercase hexadecimal", async () => {
  expect(await proofOf("abc")).toBe(
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  );
});

const TOKEN = "PM0mWATtMWrk8ORqrg_-0A";

test("Given the header that carries the token, when its name is asked, then it is X-Spot-Token", () => {
  expect(TOKEN_HEADER).toBe("X-Spot-Token");
});

test("Given two new tokens, when each is checked, then both are tokens, and they differ", () => {
  const [first, second] = [newToken(), newToken()];
  expect([isToken(first), isToken(second), first === second]).toEqual([true, true, false]);
});

test("Given text one character short, one long, padded, or of plain Base64, when each is checked, then none is a token", () => {
  const wrong = [TOKEN.slice(1), `${TOKEN}a`, `${TOKEN.slice(2)}==`, `+/${TOKEN.slice(2)}`];
  expect(wrong.map(isToken)).toEqual([false, false, false, false]);
});

test("Given a token, when its fragment of the page's address is made, then it is #token= and the token", () => {
  expect(tokenFragmentOf(TOKEN)).toBe(`#token=${TOKEN}`);
});

test("Given the fragment of a token, when the token in it is asked, then it gives the token", () => {
  expect(tokenIn(`#token=${TOKEN}`)).toBe(TOKEN);
});

test.each(["", `#other=${TOKEN}`, `#token=${TOKEN.slice(1)}`])(
  "Given the fragment %j, when the token in it is asked, then it gives none",
  (fragment) => {
    expect(tokenIn(fragment)).toBeUndefined();
  },
);
