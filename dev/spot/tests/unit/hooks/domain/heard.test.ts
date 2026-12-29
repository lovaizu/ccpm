import { expect, test } from "bun:test";
import { Heard, type News } from "../../../../../../plugins/spot/hooks/domain/heard";
import { talkOf as talkOfThreads } from "../../../../../../plugins/spot/hooks/domain/prompts";
import type { Talk } from "../../../../../../plugins/spot/hooks/domain/workers";
import type { Thread } from "../../../../../../plugins/spot/contract/thread";

const EARLIER: Thread = {
  id: "t1",
  path: "a.md",
  exchanges: [
    { id: "t1", comment: "No commas.", state: "done", messages: [{ id: "m1", text: "Done." }] },
  ],
  resolved: true,
};

const OWN: Thread = {
  id: "t2",
  path: "b.md",
  exchanges: [{ id: "t2", comment: "Why?", state: "doing" }],
};

function talkOf(...threads: Thread[]): Talk[] {
  return talkOfThreads(threads);
}

function wordsIn({ talks }: News): string[][] {
  return talks.map(({ spoken }) => spoken.map(({ words }) => words));
}

test("Given a review with an earlier thread and the comment's own, when a worker starts on the comment, then it hears all of the earlier thread and nothing of its own comment, which it's given apart", () => {
  const heard = new Heard();
  expect(wordsIn(heard.first("t2", talkOf(EARLIER, OWN), "t2"))).toEqual([
    ["<user>\nNo commas.\n</user>", "<worker>\nDone.\n</worker>"],
    [],
  ]);
});

test("Given a worker that heard the review as it started, when its thread's reply comes, then it hears only what other threads said since, nothing of its own thread", () => {
  const heard = new Heard();
  heard.first("t2", talkOf(EARLIER, OWN), "t2").taken();
  const later: Thread = {
    ...EARLIER,
    exchanges: [...EARLIER.exchanges, { id: "r1", comment: "Nor semicolons.", state: "done" }],
  };
  const own: Thread = {
    ...OWN,
    exchanges: [...OWN.exchanges, { id: "r2", comment: "Go on.", state: "waiting" }],
  };
  expect(wordsIn(heard.since("t2", talkOf(later, own)))).toEqual([
    ["<user>\nNor semicolons.\n</user>"],
  ]);
});

test("Given a worker that heard what other threads said at its last reply, when another reply comes, then it hears none of that again", () => {
  const heard = new Heard();
  heard.first("t2", talkOf(OWN), "t2").taken();
  heard.since("t2", talkOf(EARLIER, OWN)).taken();
  expect(wordsIn(heard.since("t2", talkOf(EARLIER, OWN)))).toEqual([[]]);
});

test("Given a thread whose worker heard the review, when a worker starts on it again, then the new worker hears the whole review", () => {
  const heard = new Heard();
  heard.first("t2", talkOf(EARLIER, OWN), "t2").taken();
  expect(wordsIn(heard.first("t2", talkOf(EARLIER, OWN), "t2"))).toEqual([
    ["<user>\nNo commas.\n</user>", "<worker>\nDone.\n</worker>"],
    [],
  ]);
});

test("Given a comment sent again in a thread that holds talk after it, when a worker starts on it, then it hears that talk, but not the comment", () => {
  const sentAgain: Thread = {
    ...OWN,
    exchanges: [
      { id: "t2", comment: "Why?", state: "waiting" },
      { id: "r2", comment: "Still there?", state: "done" },
    ],
  };
  expect(wordsIn(new Heard().first("t2", talkOf(sentAgain), "t2"))).toEqual([
    ["<user>\nStill there?\n</user>"],
  ]);
});

test("Given a thread whose worker heard nothing yet, when its reply comes, then it hears all that other threads said", () => {
  expect(wordsIn(new Heard().since("t2", talkOf(EARLIER, OWN)))).toEqual([
    ["<user>\nNo commas.\n</user>", "<worker>\nDone.\n</worker>"],
  ]);
});
