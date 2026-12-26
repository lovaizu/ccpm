import { expect, test } from "bun:test";
import { talkOf as talkOfThreads } from "../../../../../../plugins/spot/hooks/domain/prompts";
import {
  Heard,
  type News,
  type Post,
  type Talk,
  Untold,
  Workers,
  type Work,
} from "../../../../../../plugins/spot/hooks/domain/workers";
import type { Thread } from "../../../../../../plugins/spot/contract/thread";

const ON_README = { id: "c1", thread: "c1", path: "README.md" };
const NEXT_ON_README = { id: "c2", thread: "c2", path: "README.md" };
const LAST_ON_README = { id: "c3", thread: "c3", path: "README.md" };
const ON_CALC = { id: "c4", thread: "c4", path: "calc.py" };
const ON_NO_FILE = { id: "q1", thread: "q1" };
const OTHER_ON_NO_FILE = { id: "q2", thread: "q2" };
const REPLY_ON_NO_FILE = { id: "r1", thread: "q1" };
const REPLY_ON_README = { id: "r2", thread: "c1", path: "README.md" };

function atWorkOnTwoFiles(): Workers<Work> {
  const workers = new Workers<Work>();
  workers.take(ON_README);
  workers.started(ON_README, "a1");
  workers.take(ON_CALC);
  workers.started(ON_CALC, "a2");
  return workers;
}

test("Given no work on a file, when a comment on it is taken, then it runs at once", () => {
  expect(new Workers<Work>().take(ON_README)).toBe(true);
});

test("Given a comment running on a file, when another on that file is taken, then it waits", () => {
  const workers = new Workers<Work>();
  workers.take(ON_README);
  expect(workers.take(NEXT_ON_README)).toBe(false);
});

test("Given a comment running on a file, when one on another file is taken, then it runs at once", () => {
  const workers = new Workers<Work>();
  workers.take(ON_README);
  expect(workers.take(ON_CALC)).toBe(true);
});

test("Given a comment on no file running, when another comment on no file is taken, then it runs at once", () => {
  const workers = new Workers<Work>();
  workers.take(ON_NO_FILE);
  expect(workers.take(OTHER_ON_NO_FILE)).toBe(true);
});

test("Given a comment on no file running, when a reply to its thread is taken, then it waits", () => {
  const workers = new Workers<Work>();
  workers.take(ON_NO_FILE);
  expect(workers.take(REPLY_ON_NO_FILE)).toBe(false);
});

test("Given two comments waiting on a file, when the running one ends and then the next, then each that waited runs in the order taken, and none after the last", () => {
  const workers = new Workers<Work>();
  workers.take(ON_README);
  workers.take(NEXT_ON_README);
  workers.take(LAST_ON_README);
  expect([
    workers.end(ON_README),
    workers.end(NEXT_ON_README),
    workers.end(LAST_ON_README),
  ]).toEqual([NEXT_ON_README, LAST_ON_README, undefined]);
});

test("Given the last work on a file ended, when a comment on it is taken, then it runs at once", () => {
  const workers = new Workers<Work>();
  workers.take(ON_README);
  workers.end(ON_README);
  expect(workers.take(NEXT_ON_README)).toBe(true);
});

test("Given a comment whose worker started, when its work and its thread's worker are asked, then each is the comment's", () => {
  const workers = new Workers<Work>();
  workers.take(ON_README);
  workers.started(ON_README, "a1");
  expect([workers.workOf("a1"), workers.agentOf("c1")]).toEqual([ON_README, "a1"]);
});

test("Given a comment's worker whose work ended, when its work and its thread's worker are asked, then it works on none and is still the thread's", () => {
  const workers = new Workers<Work>();
  workers.take(ON_README);
  workers.started(ON_README, "a1");
  workers.end(ON_README);
  expect([workers.workOf("a1"), workers.agentOf("c1")]).toEqual([undefined, "a1"]);
});

test("Given a reply that goes to its thread's worker, when the worker's work is asked, then it is the reply", () => {
  const workers = new Workers<Work>();
  workers.take(ON_README);
  workers.started(ON_README, "a1");
  workers.take(REPLY_ON_README);
  const reply = workers.end(ON_README);
  if (reply === undefined) throw new Error("no reply waited on the work's end");
  workers.started(reply, "a1");
  expect(workers.workOf("a1")).toEqual(REPLY_ON_README);
});

test("Given a comment sent again whose new worker started, when its thread's worker is asked, then it is the new one", () => {
  const workers = new Workers<Work>();
  workers.take(ON_README);
  workers.started(ON_README, "a1");
  workers.end(ON_README);
  workers.take(ON_README);
  workers.started(ON_README, "a2");
  expect(workers.agentOf("c1")).toBe("a2");
});

test("Given workers on two files, when the work of one ends, then the other still works on its own", () => {
  const workers = atWorkOnTwoFiles();
  workers.end(ON_CALC);
  expect([workers.workOf("a1"), workers.workOf("a2")]).toEqual([ON_README, undefined]);
});

test("Given workers at work, when the work of the main loop, which has no agentId, is asked, then there is none", () => {
  expect(atWorkOnTwoFiles().workOf(undefined)).toBeUndefined();
});

test("Given no worker started, when an agent's work and a thread's worker are asked, then there are none", () => {
  const workers = new Workers<Work>();
  expect([workers.workOf("a1"), workers.agentOf("c1")]).toEqual([undefined, undefined]);
});

test("Given workers on two files, when the workers on the ids of one of them and of a waiting comment are asked, then it gives only the running one's", () => {
  const workers = atWorkOnTwoFiles();
  workers.take(NEXT_ON_README);
  expect(workers.agentsOn(["c4", "c2"])).toEqual(["a2"]);
});

test("Given a comment that waits, when the waiting ones of its id and of a running comment are dropped, then only it is dropped, and it no longer runs next", () => {
  const workers = new Workers<Work>();
  workers.take(ON_README);
  workers.take(NEXT_ON_README);
  workers.take(LAST_ON_README);
  expect([workers.drop(["c1", "c2"]), workers.end(ON_README)]).toEqual([
    [NEXT_ON_README],
    LAST_ON_README,
  ]);
});

test("Given no comment that waits, when ids are dropped, then none is dropped", () => {
  const workers = new Workers<Work>();
  workers.take(ON_README);
  expect(workers.drop(["c1"])).toEqual([]);
});

test("Given comments on two files whose workers aren't known yet, when the id of one is dropped, then only it counts as stopped, and none is dropped from a queue", () => {
  const workers = new Workers<Work>();
  workers.take(ON_README);
  workers.take(ON_CALC);
  expect([workers.drop(["c1"]), workers.isStopped(ON_README), workers.isStopped(ON_CALC)]).toEqual([
    [],
    true,
    false,
  ]);
});

test("Given a comment whose worker is known, when its id is dropped, then it doesn't count as stopped, as its worker is stopped by its agent", () => {
  const workers = new Workers<Work>();
  workers.take(ON_README);
  workers.started(ON_README, "a1");
  workers.drop(["c1"]);
  expect(workers.isStopped(ON_README)).toBe(false);
});

test("Given a comment that left its file's queue as the one before ended, when its id is dropped before its worker is known, then it counts as stopped", () => {
  const workers = new Workers<Work>();
  workers.take(ON_README);
  workers.take(NEXT_ON_README);
  workers.end(ON_README);
  workers.drop(["c2"]);
  expect(workers.isStopped(NEXT_ON_README)).toBe(true);
});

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

// What each thread of a cut review still says, by its words, so that a case reads what reaches the
// worker.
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

const SAID: Post = {
  told: { to: "/messages", id: "c1", said: { text: "Got it." } },
  thread: "c1",
  where: "README.md",
};

const DONE: Post = {
  told: { to: "/states", id: "c1", state: "done" },
  thread: "c1",
  where: "README.md",
};

const ELSEWHERE: Post = { told: { to: "/states", id: "c4", state: "doing" }, thread: "c4" };

/** The posts that a round tries, in the order tried, where those in `unanswered` get no answer. */
async function tried(untold: Untold, post?: Post, unanswered: Post[] = []): Promise<Post[]> {
  const posts: Post[] = [];
  await untold.tell(post, async (each) => {
    posts.push(each);
    return !unanswered.includes(each);
  });
  return posts;
}

test("Given works that run, start, and wait on a file, when what's under way is asked, then it gives each, and no more once one has ended", () => {
  const workers = new Workers<Work>();
  for (const work of [ON_README, NEXT_ON_README, LAST_ON_README, ON_CALC]) workers.take(work);
  workers.started(ON_CALC, "a1");
  const before = workers.underWay().sort();
  workers.end(ON_CALC);
  expect([before, workers.underWay().sort()]).toEqual([
    ["c1", "c2", "c3", "c4"],
    ["c1", "c2", "c3"],
  ]);
});

test("Given a work whose end didn't get through, when the next server is to start, then it's under way beside the others, until that server hears its end", async () => {
  const untold = new Untold();
  await tried(untold, DONE, [DONE]);
  const kept = untold.working(["c2", "c1"]);
  await tried(untold);
  expect([kept, untold.working(["c2"])]).toEqual([["c2", "c1"], ["c2"]]);
});

test("Given a message that didn't get through, when its thread's end comes and then all get through, then the end waits, and they go in the order said and no more", async () => {
  const untold = new Untold();
  await tried(untold, SAID, [SAID]);
  expect([await tried(untold, DONE, [SAID]), await tried(untold), await tried(untold)]).toEqual([
    [SAID],
    [SAID, DONE],
    [],
  ]);
});

test("Given a message that didn't get through, when another thread's state comes, then it goes", async () => {
  const untold = new Untold();
  await tried(untold, SAID, [SAID]);
  expect(await tried(untold, ELSEWHERE, [SAID])).toEqual([SAID, ELSEWHERE]);
});

test("Given a message whose answer is due, when its thread's end comes, then it goes after the message's answer", async () => {
  const untold = new Untold();
  const answer = Promise.withResolvers<boolean>();
  const posts: Post[] = [];
  const first = untold.tell(SAID, (each) => {
    posts.push(each);
    return answer.promise;
  });
  const second = tried(untold, DONE);
  await Promise.resolve();
  const whileDue = [...posts];
  answer.resolve(true);
  await first;
  expect([whileDue, await second]).toEqual([[SAID], [DONE]]);
});
