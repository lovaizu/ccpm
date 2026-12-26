import {
  asked,
  dataOf,
  failAsStopped,
  reply,
  replyChanged,
  replyHeldBefore,
  replyRenamed,
  replyThenStop,
  settle,
  settleOnFakeClock,
  TOKEN,
} from "../browser";
import { afterEach, expect, jest, test } from "bun:test";
import { flush } from "solid-js";
import { makeClient } from "../../../../src/api/client";
import { followServer, type Holders } from "../../../../src/app/link";
import { t } from "../rig";

const LOST =
  "spot: disconnected from Claude Code. The page reconnects once spot's server runs again, as after claude --resume. To reconnect now: Run /spot:up in Claude Code, then open the URL it shows.";

const KEPT = "GET /api/events, with work kept, then 10 seconds with nothing told";

// What each holder was handed, in order, and why the link was told lost.
function follow(token: string = TOKEN) {
  const heard: Array<[string, unknown]> = [];
  const lost: string[] = [];
  const hold = (event: string) => (data: unknown) => heard.push([event, data]);
  const holders: Holders = {
    ready: hold("ready"),
    session: hold("session"),
    thread: hold("thread"),
    resolved: hold("resolved"),
    part: hold("part"),
    result: hold("result"),
    changed: hold("changed"),
  };
  const link = followServer(makeClient(token, t), holders, t);
  const stop = link.start((why) => lost.push(why));
  const state = () => {
    flush();
    return link.state();
  };
  return { heard, lost, state, stop };
}

afterEach(() => {
  jest.useRealTimers();
});

async function pass(ms: number): Promise<void> {
  jest.advanceTimersByTime(ms);
  await settleOnFakeClock();
}

test("Given a page before its link stands, when it's asked, then the link is being made", () => {
  reply("GET /api/events");
  const { state, stop } = follow();
  stop();
  expect(state()).toBe("connecting");
});

test("Given the stream of the server's events, when each comes, then each goes to its holder in order, and the link stands", async () => {
  reply("GET /api/events");
  const { heard, lost, state, stop } = follow();
  await settle();
  const shown = [state(), heard.map(([, data]) => data), lost];
  stop();
  expect<unknown>(shown).toEqual(["open", dataOf("GET /api/events"), []]);
});

test("Given the stream paused before the thread's resolve, when the events before it have come, then the resolve isn't handed yet", async () => {
  const resume = replyHeldBefore("GET /api/events", "resolved");
  const { heard, stop } = follow();
  await settle();
  const before = heard.map(([event]) => event);
  resume();
  await settle();
  stop();
  expect([before.includes("resolved"), heard.at(-1)?.[0]]).toEqual([false, "resolved"]);
});

test("Given the link standing, when the server stops, then the link is lost, it's told why once, and the page tries every 2 seconds until the server runs again", async () => {
  replyThenStop("GET /api/events");
  failAsStopped();
  reply(KEPT);
  jest.useFakeTimers();
  const { lost, state, stop } = follow();
  await settleOnFakeClock();
  const first = state();
  await pass(1999);
  const before = asked.length;
  await pass(1);
  const stillLost = state();
  await pass(2000);
  const back = state();
  stop();
  expect([first, before, stillLost, back, asked.length, lost]).toEqual([
    "lost",
    1,
    "lost",
    "open",
    3,
    [LOST],
  ]);
});

test("Given the link ended, when the page closes the stream while it waits to try again, then it tries no more", async () => {
  failAsStopped();
  jest.useFakeTimers();
  const { stop } = follow();
  await settleOnFakeClock();
  stop();
  await pass(2100);
  expect(asked.length).toBe(1);
});

test("Given an address with no token, when the page connects, then the link is lost, told the address has no token, and nothing is asked", async () => {
  const { lost, state } = follow("");
  await settle();
  expect([state(), lost, asked]).toEqual([
    "lost",
    ["spot: this URL has no token. Run /spot:up in Claude Code, then open the URL it shows."],
    [],
  ]);
});

test("Given a token the server refuses, when the page connects, then the link is lost, told to open the address again, and the page tries no more", async () => {
  reply("GET /api/events, no token");
  jest.useFakeTimers();
  const { lost, state } = follow();
  await settleOnFakeClock();
  await pass(2100);
  expect([state(), lost, asked.length]).toEqual([
    "lost",
    [
      "spot: the server rejected this page's token. Run /spot:up in Claude Code, then open the URL it shows.",
    ],
    1,
  ]);
});

test.each([
  {
    given: "a session event that the page can't read",
    event: "session",
    data: { branch: "main" },
  },
  { given: "a resolved event with no id", event: "resolved", data: {} },
  { given: "a changed event that is no object", event: "changed", data: "a.md" },
])(
  "Given $given, when it comes, then the link is lost, told the event that the page can't read, and the page tries no more",
  async ({ event, data }) => {
    replyChanged("GET /api/events", event, data);
    jest.useFakeTimers();
    const { lost, state } = follow();
    await settleOnFakeClock();
    await pass(2100);
    expect([state(), lost.map((why) => why.includes(event)), asked.length]).toEqual([
      "lost",
      [true],
      1,
    ]);
  },
);

test("Given an event whose name the page doesn't know, when it comes, then the link is lost and the page is told to reload", async () => {
  replyRenamed("GET /api/events", "changed", "moved");
  const { lost, state } = follow();
  await settle();
  expect([state(), lost]).toEqual([
    "lost",
    ["spot: the server sent the event moved, which this page doesn't know. Reload the page"],
  ]);
});
