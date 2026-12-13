import { asked, replyThenStop, reply, settleOnFakeClock } from "../browser";
import { expect, jest, test } from "bun:test";
import { flush } from "solid-js";
import { widthPxOf } from "../../../../src/state/preferences";
import { connect } from "../../../../src/state/session";
import { keptView } from "../../../../src/state/view";

test("Given the link back after the server stopped, when its ready comes, then the page keeps where the user stands and their preferences, and sends both to the server again", async () => {
  replyThenStop("GET /api/events");
  reply(
    "GET /api/events, with work kept, then 10 seconds with nothing told",
    "PUT /api/view",
    "PUT /api/preferences",
  );
  jest.useFakeTimers();
  const stop = connect();
  await settleOnFakeClock();
  flush();
  const before = keptView();
  asked.length = 0;
  jest.advanceTimersByTime(2000);
  await settleOnFakeClock();
  jest.useRealTimers();
  flush();
  const shown = [keptView(), widthPxOf("lane")];
  stop();
  expect([
    shown,
    asked.filter((each) => each.method === "PUT").map((each) => [each.path, each.body]),
  ]).toEqual([
    [before, undefined],
    [
      ["/api/view", JSON.stringify(before)],
      ["/api/preferences", "{}"],
    ],
  ]);
});
