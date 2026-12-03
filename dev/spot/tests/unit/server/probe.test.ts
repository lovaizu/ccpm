import { expect, test } from "bun:test";
import { proofOf } from "../../../../../plugins/spot/server/probe";

test("Given a token, when the probe's proof is asked, then it is the token's SHA-256 digest in lowercase hexadecimal", async () => {
  expect(await proofOf("abc")).toBe(
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  );
});
