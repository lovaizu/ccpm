import { PAGE, TOKEN } from "../browser";
import { expect, test } from "bun:test";
import { MissingToken, tokenOf } from "../../../../src/api/token";
import { thrown } from "../../thrown";

const NO_TOKEN =
  "spot: this URL has no token. Run /spot:up in Claude Code, then open the URL it shows.";

test("Given the address's hash of the token that /spot:up gave, when the page reads it, then it is the token", () => {
  expect(tokenOf(new URL(PAGE).hash)).toBe(TOKEN);
});

test("Given an address with no hash, when the page reads its token, then it refuses, saying to open the address /spot:up gave", () => {
  expect(thrown(() => tokenOf(""))).toEqual({
    type: MissingToken,
    message: NO_TOKEN,
  });
});

test("Given a token of 21 characters, when the page reads it, then it refuses as MissingToken", () => {
  expect(thrown(() => tokenOf(`#token=${TOKEN.slice(1)}`))).toEqual({
    type: MissingToken,
    message: NO_TOKEN,
  });
});
