// The cases of hooks/running.ts, run by `claude plugin test`. Each body is empty and fails
// until the first task of development fills it from its title.
import { test } from "claude-code/testing";

test("Given a mod that starts a conversation, when start runs, then the agent and the tools are registered, then reopen is called, then the wait and the watch are spawned, in that order", () => {
  throw new Error("empty case 1 of running: the first task of development fills it");
});

test("Given start having run, when the first poll of points runs, then it asks the script with --again", () => {
  throw new Error("empty case 2 of running: the first task of development fills it");
});

test("Given a conversation that is up, when start runs a second time, then no further spawn, registration, or timer follows", () => {
  throw new Error("empty case 3 of running: the first task of development fills it");
});

test("Given a wait that prints a notice line, when the line comes, then handover.give gets that notice", () => {
  throw new Error("empty case 4 of running: the first task of development fills it");
});

test("Given a wait that prints a line that is not a notice, when the line comes, then raiseTrouble is called once with a text that holds the line", () => {
  throw new Error("empty case 5 of running: the first task of development fills it");
});

test("Given a feed that ends with an error, twice with the same text, when the ends come, then raiseTrouble is called once for that text", () => {
  throw new Error("empty case 6 of running: the first task of development fills it");
});

test("Given the clock at 0, when it advances 6000, then points are polled three times", () => {
  throw new Error("empty case 7 of running: the first task of development fills it");
});

test("Given the clock at 0, when it advances 10000, then two glances ran and the band's state was set twice", () => {
  throw new Error("empty case 8 of running: the first task of development fills it");
});

test("Given pieces whose repositories change after 60000 ms, when the clock advances 60000, then the watch restarts once with the new set, and not again while the set stays", () => {
  throw new Error("empty case 9 of running: the first task of development fills it");
});

test("Given two pieces of one repository, when the clock advances 60000, then the watch restarts for no change of its set", () => {
  throw new Error("empty case 10 of running: the first task of development fills it");
});

test("Given no piece's repository, when start runs and then a piece appears and the clock advances 60000, then the watch is not spawned at start and is spawned once the piece's repository is listed", () => {
  throw new Error("empty case 11 of running: the first task of development fills it");
});

test("Given a conversation that is up, when stopRunning runs and the clock advances an hour, then the feeds ended and no call of the engine happens", () => {
  throw new Error("empty case 12 of running: the first task of development fills it");
});
