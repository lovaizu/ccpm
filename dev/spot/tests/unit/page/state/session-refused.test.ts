import { asked, notices, reply, settle } from "../browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { connect, link } from "../../../../src/state/session";

test("Given a token the server refuses, when the page connects, then the link ends, the user is told to open the address again, and the page tries no more", async () => {
  reply("GET /api/events, no token");
  connect();
  await settle();
  await Bun.sleep(2100);
  flush();
  expect([link(), (await notices()).at(-1), asked.length]).toEqual([
    "lost",
    {
      type: "error",
      title:
        "spot: the server rejected this page's token. Run /spot:up in Claude Code, then open the URL it shows.",
    },
    1,
  ]);
}, 10_000);
