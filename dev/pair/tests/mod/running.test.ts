// The cases of hooks/running.ts, run by `claude plugin test`. Each body is a return marked
// TODO(rn@ccpm) until the first task of development fills it from its title; the kit has no skip.
import { test } from "claude-code/testing";

test("Given a mod that starts a conversation, when start runs, then the agent and the tools are registered, then reopen is called, then the wait and the watch are spawned, in that order", () => {
  // TODO(rn@ccpm): the first task of development fills case 1 of running from its title.
  return;
});

test("Given start having run, when the first poll of points runs, then points.poll was called with true, and each later poll with false, so that whether the open point is shown again is point.ts's to decide", () => {
  // TODO(rn@ccpm): the first task of development fills case 2 of running from its title.
  return;
});

test("Given a conversation that is up, when start runs a second time, then no further spawn, registration, or timer follows", () => {
  // TODO(rn@ccpm): the first task of development fills case 3 of running from its title.
  return;
});

test("Given a wait that prints a notice line, when the line comes, then handover.give gets that notice", () => {
  // TODO(rn@ccpm): the first task of development fills case 4 of running from its title.
  return;
});

test("Given a wait that prints a line that is not a notice, when the line comes, then raiseTrouble is called once with a text that holds the line", () => {
  // TODO(rn@ccpm): the first task of development fills case 5 of running from its title.
  return;
});

test("Given a feed that ends with an error, twice with the same text, when the ends come, then raiseTrouble is called once for that text", () => {
  // TODO(rn@ccpm): the first task of development fills case 6 of running from its title.
  return;
});

test("Given the clock at 0 and no turn running, when it advances 6000, then points.poll(false) ran three times", () => {
  // TODO(rn@ccpm): the first task of development fills case 7 of running from its title.
  return;
});

test("Given the clock at 0, when it advances 10000, then two glances ran and the band's state was set twice", () => {
  // TODO(rn@ccpm): the first task of development fills case 8 of running from its title.
  return;
});

test("Given pieces whose repositories change after 60000 ms, when the clock advances 60000, then the watch restarts once with the new set, and not again while the set stays", () => {
  // TODO(rn@ccpm): the first task of development fills case 9 of running from its title.
  return;
});

test("Given two pieces of one repository, when the clock advances 60000, then the watch restarts for no change of its set", () => {
  // TODO(rn@ccpm): the first task of development fills case 10 of running from its title.
  return;
});

test("Given no piece's repository, when start runs and then a piece appears and the clock advances 60000, then the watch is not spawned at start and is spawned once the piece's repository is listed", () => {
  // TODO(rn@ccpm): the first task of development fills case 11 of running from its title.
  return;
});

test("Given a conversation that is up, when stopRunning runs and the clock advances an hour, then the feeds ended and no call of the engine happens", () => {
  // TODO(rn@ccpm): the first task of development fills case 12 of running from its title.
  return;
});
