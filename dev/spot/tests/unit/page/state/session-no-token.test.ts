import { asked, notices, settle } from "../browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { link } from "../../../../src/state/commands";
import { connect } from "../../../../src/state/session";

test("Given an address with no token, when the page connects, then the link ends, the user is told the address has no token, and nothing is asked", async () => {
  location.hash = "";
  connect();
  await settle();
  flush();
  expect([link(), (await notices()).at(-1), asked]).toEqual([
    "lost",
    {
      type: "error",
      title:
        "spot: this URL has no token. Run /spot:up in Claude Code, then open the URL it shows.",
    },
    [],
  ]);
});
