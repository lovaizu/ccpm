import { expect, test } from "bun:test";
import {
  countsByPath,
  hasUnseenMessage,
  pathsWithUnseenMessage,
  stateOfThread,
  threadsOn,
} from "../../../../../src/features/feedback/feedback";
import type { State, Thread } from "../../../../../../../plugins/spot/contract/thread";
import { REPLIED, toldMore } from "./threads";

const ON_DIFF: Thread = {
  id: "d1",
  path: "README.md",
  diff: true,
  exchanges: [
    { id: "d1", comment: "Why gone?", state: "done", messages: [{ id: "m2", text: "Stale." }] },
  ],
};
const QUESTION: Thread = {
  id: "q1",
  exchanges: [
    { id: "q1", comment: "Where?", state: "done", messages: [{ id: "m3", text: "Here." }] },
  ],
};
const ALL = [REPLIED, ON_DIFF, QUESTION];

const seen =
  (...ids: string[]) =>
  (id: string) =>
    ids.includes(id);

test.each([
  { given: "a file's threads", path: "README.md", onDiff: false, then: [REPLIED] },
  { given: "a diff's threads", path: "README.md", onDiff: true, then: [ON_DIFF] },
  {
    given: "the questions on no file, in PR mode",
    path: undefined,
    onDiff: true,
    then: [QUESTION],
  },
])("Given $given, when the page reads them, then those alone show", ({ path, onDiff, then }) => {
  expect<unknown>(threadsOn(ALL, path, onDiff)).toEqual(then);
});

test("Given threads on a file, its diff and no file, when the page counts those on each side, then each side counts its own and no question", () => {
  expect([[...countsByPath(ALL, false)], [...countsByPath([...ALL, ON_DIFF], true)]]).toEqual([
    [["README.md", 1]],
    [["README.md", 2]],
  ]);
});

test("Given a message not yet seen on a diff alone, when the page lists the files with a new message on each side, then it lists the diff's file alone, and no file for a question", () => {
  expect([
    [...pathsWithUnseenMessage(ALL, true, seen("m1"))],
    [...pathsWithUnseenMessage(ALL, false, seen("m1"))],
  ]).toEqual([["README.md"], []]);
});

test("Given a thread whose first word is seen, when its worker's result follows, then it holds a message unseen", () => {
  const resulted = toldMore(REPLIED, "m9", "Changed it.");
  expect([hasUnseenMessage(REPLIED, seen("m1")), hasUnseenMessage(resulted, seen("m1"))]).toEqual([
    false,
    true,
  ]);
});

const states = (...each: State[]): Thread => ({
  id: "s1",
  exchanges: each.map((state, at) => ({ id: `e${at}`, comment: "?", state })),
});

test.each([
  { each: ["done", "waiting", "doing"], then: "doing" },
  { each: ["done", "waiting"], then: "waiting" },
  { each: ["done", "done"], then: "done" },
] as const)(
  "Given a thread whose exchanges stand at $each, when the page reads where it stands, then it is $then",
  ({ each, then }) => {
    expect<string>(stateOfThread(states(...each))).toBe(then);
  },
);
