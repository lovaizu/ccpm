import { asked, notices, reply, settleOnFakeClock } from "../browser";
import { expect, jest, test } from "bun:test";
import { flush } from "solid-js";
import { link } from "../../../../src/state/commands";
import { connect } from "../../../../src/state/session";

test("Given a token the server refuses, when the page connects, then the link ends, the user is told to open the address again, and the page tries no more", async () => {
  jest.useFakeTimers();
  reply("GET /api/events, no token");
  connect();
  await settleOnFakeClock();
  jest.advanceTimersByTime(2100);
  await settleOnFakeClock();
  jest.useRealTimers();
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
});
