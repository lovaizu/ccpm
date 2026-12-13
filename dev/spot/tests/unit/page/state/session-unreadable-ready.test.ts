import { asked, notices, replyChanged, settleOnFakeClock } from "../browser";
import { expect, jest, test } from "bun:test";
import { flush } from "solid-js";
import { link } from "../../../../src/state/commands";
import { connect } from "../../../../src/state/session";

test("Given a ready event whose session the page can't read, when the page connects, then the link ends, the user is told why, and the page tries no more", async () => {
  replyChanged("GET /api/events", "ready", {
    threads: [],
    view: { seen: [] },
    preferences: {},
    session: { isBusy: "no" },
    version: "0.1.0",
  });
  jest.useFakeTimers();
  const stop = connect();
  await settleOnFakeClock();
  jest.advanceTimersByTime(2100);
  await settleOnFakeClock();
  jest.useRealTimers();
  flush();
  const shown = [link(), (await notices()).at(-1), asked.length];
  stop();
  expect(shown).toEqual([
    "lost",
    {
      type: "error",
      title:
        'spot: the server sent a session that the page can\'t read: a session must be a JSON object whose "isBusy" is true or false, not "no"',
    },
    1,
  ]);
});
