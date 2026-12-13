import { failAsStopped, notices, replyThenStop, reply, settleOnFakeClock } from "../browser";
import { afterEach, beforeEach, expect, jest, test } from "bun:test";
import { flush } from "solid-js";
import { ask, link } from "../../../../src/state/commands";
import { connect } from "../../../../src/state/session";
import { rejected } from "../../thrown";

const LOST =
  "spot: disconnected from Claude Code. The page reconnects once spot's server runs again, as after claude --resume. To reconnect now: Run /spot:up in Claude Code, then open the URL it shows.";

// When the page asked for the stream each time, by the fake clock of performance.now(), so that a
// case reads how far apart the page's tries are.
const tries: number[] = [];
const browserFetch = globalThis.fetch;
function fetchCounted(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  if (new URL(String(input), location.href).pathname === "/api/events") {
    tries.push(performance.now());
  }
  return browserFetch(input, init);
}
globalThis.fetch = Object.assign(fetchCounted, { preconnect: browserFetch.preconnect });

beforeEach(() => {
  tries.length = 0;
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

async function pass(ms: number): Promise<void> {
  jest.advanceTimersByTime(ms);
  await settleOnFakeClock();
  flush();
}

test("Given the link standing, when the server stops, then the link ends, the user is told once, commands fail, and the page tries every 2 seconds until the server runs again", async () => {
  const toldBefore = (await notices()).filter((each) => each.title === LOST).length;
  replyThenStop("GET /api/events");
  failAsStopped();
  reply(
    "GET /api/events, with work kept, then 10 seconds with nothing told",
    "PUT /api/view",
    "PUT /api/preferences",
  );
  const stop = connect();
  await settleOnFakeClock();
  flush();
  const lost = link();
  const refused = await rejected(ask("tree", {}));
  await pass(2000);
  const stillLost = link();
  await pass(2000);
  const back = link();
  stop();
  expect([
    lost,
    refused,
    stillLost,
    back,
    (await notices()).filter((each) => each.title === LOST).length - toldBefore,
    tries.slice(1).map((at, index) => at - (tries[index] ?? Number.NaN)),
  ]).toEqual(["lost", { type: Error, message: LOST }, "lost", "open", 1, [2000, 2000]]);
});
