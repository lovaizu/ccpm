import { expect, test } from "bun:test";
import { Untold, type Post } from "../../../../../plugins/spot/hooks/untold";

const SAID: Post = {
  path: "/messages",
  message: { id: "c1", text: "Got it." },
  lost: "a worker's message",
};

const DONE: Post = {
  path: "/states",
  message: { id: "c1", state: "done" },
  lost: "where a comment stands",
};

test("Given two works taken, when one ends, then only the other is under way", () => {
  const untold = new Untold();
  untold.took("c1");
  untold.took("c2");
  untold.ended("c1");
  expect(untold.working()).toEqual(["c2"]);
});

test("Given a work that ended while no server ran, when the next server is to start, then the work is under way until that server hears its end", () => {
  const untold = new Untold();
  untold.took("c1");
  untold.ended("c1");
  untold.keep(DONE);
  expect(untold.working()).toEqual(["c1"]);
});

test("Given a message and then an end kept, when they're taken, then they come in that order and none stays kept", () => {
  const untold = new Untold();
  untold.keep(SAID);
  untold.keep(DONE);
  expect([untold.takeKept(), untold.takeKept()]).toEqual([[SAID, DONE], []]);
});
