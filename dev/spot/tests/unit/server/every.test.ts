import { expect, test } from "bun:test";
import { isEveryAddress } from "../../../../../plugins/spot/server/every";

test("Given 0.0.0.0, when spot tells whether it is every address, then it is", () => {
  expect(isEveryAddress("0.0.0.0")).toBe(true);
});

test("Given ::, when spot tells whether it is every address, then it is", () => {
  expect(isEveryAddress("::")).toBe(true);
});

test("Given 127.0.0.1, ::1, and an address of one interface, when spot tells whether each is every address, then none is", () => {
  expect(["127.0.0.1", "::1", "172.17.0.1"].map(isEveryAddress)).toEqual([false, false, false]);
});
