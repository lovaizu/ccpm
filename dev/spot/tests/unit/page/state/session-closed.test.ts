import { asked, failAsStopped, settleOnFakeClock } from "../browser";
import { afterEach, beforeEach, expect, jest, test } from "bun:test";
import { connect } from "../../../../src/state/session";

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

test("Given the link ended, when the page closes the stream while it waits to try again, then it tries no more", async () => {
  failAsStopped();
  const stop = connect();
  await settleOnFakeClock();
  stop();
  jest.advanceTimersByTime(2100);
  await settleOnFakeClock();
  expect(asked.filter((each) => each.path === "/api/events").length).toBe(1);
});
