import { expect, test } from "bun:test";
import { isEveryAddress, portsToTry, proofOf } from "../../../../../plugins/spot/contract/address";

test("Given 0.0.0.0, when spot tells whether it is every address, then it is", () => {
  expect(isEveryAddress("0.0.0.0")).toBe(true);
});

test("Given ::, when spot tells whether it is every address, then it is", () => {
  expect(isEveryAddress("::")).toBe(true);
});

test("Given 127.0.0.1, ::1, and an address of one interface, when spot tells whether each is every address, then none is", () => {
  expect(["127.0.0.1", "::1", "172.17.0.1"].map(isEveryAddress)).toEqual([false, false, false]);
});

test("Given no fixed port, when spot lists the ports to try, then they are 7531 to 7540 in turn, then 0 for a free port that the system gives", () => {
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
