import { asked, failAsStopped, notices, replyThenStop, reply, settle } from "../browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { ask } from "../../../../src/state/commands";
import { connect, link } from "../../../../src/state/session";
import { rejected } from "../../thrown";

const LOST =
  "spot: disconnected from Claude Code. The page reconnects once spot's server runs again, as after claude --resume. To reconnect now: Run /spot:up in Claude Code, then open the URL it shows.";

// When the page asked for the stream each time, by the clock of performance.now(), so that a case
// reads how far apart the page's tries are, however long the machine takes to run the case itself.
const tries: number[] = [];
const browserFetch = globalThis.fetch;
globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
  if (new URL(String(input), location.href).pathname === "/api/events") {
    tries.push(performance.now());
  }
  return browserFetch(input, init);
}) as typeof fetch;

// Resolves once the page has asked for the stream `count` times in the case.
async function triesReach(count: number): Promise<void> {
  while (tries.length < count) await Bun.sleep(10);
  await settle();
  flush();
}

test("Given the link standing, when the server stops, then the link ends, the user is told once, commands fail, and the page tries every 2 seconds until the server runs again", async () => {
  tries.length = 0;
  const toldBefore = (await notices()).filter((each) => each.title === LOST).length;
  replyThenStop("GET /api/events");
  failAsStopped();
  reply("GET /api/events, with work kept, then 10 seconds with nothing told", "PUT /api/view");
  const stop = connect();
  await settle();
  flush();
  const lost = link();
  const refused = await rejected(ask("tree", {}));
  await triesReach(2);
  const stillLost = link();
  await triesReach(3);
  const back = link();
  stop();
  expect([
    lost,
    refused,
    stillLost,
    back,
    (await notices()).filter((each) => each.title === LOST).length - toldBefore,
    asked.filter((each) => each.path === "/api/events").length,
    tries.slice(1).map((at, index) => at - (tries[index] as number) >= 2000),
  ]).toEqual(["lost", { type: Error, message: LOST }, "lost", "open", 1, 3, [true, true]]);
}, 10_000);

test("Given the link ended, when the page closes the stream while it waits to try again, then it tries no more", async () => {
  failAsStopped();
  const stop = connect();
  await settle();
  stop();
  await Bun.sleep(2100);
  expect(asked.filter((each) => each.path === "/api/events").length).toBe(1);
}, 10_000);
