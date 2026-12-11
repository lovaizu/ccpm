import { expect, test } from "bun:test";
import { messagesOf } from "../../../../../src/features/feedback/messages";
import type { Exchange, Thread } from "../../../../../src/state/feedback";

const thread = (...exchanges: Exchange[]): Thread => ({ id: "t1", exchanges });

test("Given a thread whose answers each came before the next reply, when its messages are ordered, then each comment and reply shows with its handoff and answer", () => {
  const first: Exchange = { id: "t1", comment: "Why?", handoff: "Handed on.", answer: "Done." };
  const later: Exchange = { id: "r1", comment: "Yet?", progress: "running" };
  expect(messagesOf(thread(first, later))).toEqual([
    { kind: "comment", exchange: first, handoff: true, ending: true },
    { kind: "comment", exchange: later, handoff: true, ending: true },
  ]);
});

test("Given a comment's answer and handoff that came after later replies, when the thread's messages are ordered, then each shows below the reply it came after, in the order they came", () => {
  const first: Exchange = {
    id: "t1",
    comment: "Why?",
    handoff: "Handed on.",
    handoffAt: { after: "r1", nth: 1 },
    answer: "Done.",
    endingAt: { after: "r2", nth: 3 },
  };
  const second: Exchange = {
    id: "r1",
    comment: "Yet?",
    answer: "Not yet.",
    endingAt: { after: "r1", nth: 2 },
  };
  const third: Exchange = { id: "r2", comment: "Still?", answer: "Not started." };
  expect(messagesOf(thread(first, second, third))).toEqual([
    { kind: "comment", exchange: first, handoff: false, ending: false },
    { kind: "comment", exchange: second, handoff: true, ending: false },
    { kind: "handoff", exchange: first },
    { kind: "ending", exchange: second },
    { kind: "comment", exchange: third, handoff: true, ending: true },
    { kind: "ending", exchange: first },
  ]);
});

test("Given an answer below a reply that the thread no longer holds, when its messages are ordered, then the answer shows last", () => {
  const first: Exchange = {
    id: "t1",
    comment: "Why?",
    answer: "Done.",
    endingAt: { after: "r1", nth: 1 },
  };
  const later: Exchange = { id: "r2", comment: "Yet?" };
  expect(messagesOf(thread(first, later))).toEqual([
    { kind: "comment", exchange: first, handoff: true, ending: false },
    { kind: "comment", exchange: later, handoff: true, ending: true },
    { kind: "ending", exchange: first },
  ]);
});
