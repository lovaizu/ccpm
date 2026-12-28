import { expect, test } from "bun:test";
import { Workers, type Work } from "../../../../../../plugins/spot/hooks/domain/workers";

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

test("Given a comment running on a file, when another on that file is taken, then it waits, as two workers that change one file at once may write over each other", () => {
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
