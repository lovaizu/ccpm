// The cases of hooks/report.ts, run by `claude plugin test`. Each body is empty and fails
// until the first task of development fills it from its title.
import { test } from "claude-code/testing";

test("Given a report of an agent that is not the notice agent, when takeReport reads it, then it gives undefined, and handover, scripts, and the engine are called for nothing", () => {
  throw new Error("empty case 1 of report: the first task of development fills it");
});

test("Given a completed report, no sent notice open, when takeReport reads it, then it gives { consumed } with a reason naming pairbell, ended was called, and nothing was retried or raised", () => {
  throw new Error("empty case 2 of report: the first task of development fills it");
});

test("Given a completed report, one sent notice open that was never retried, when takeReport reads it, then that notice is retried by handover.retry once, nothing is raised, and the report is consumed", () => {
  throw new Error("empty case 3 of report: the first task of development fills it");
});

test("Given a completed report, a sent notice open that was retried before, when takeReport reads it, then raiseOpen is called with exactly that id, as the notice came, and the other ids are left alone", () => {
  throw new Error("empty case 4 of report: the first task of development fills it");
});

test("Given a completed report, an open notice that was never sent to this agent, when takeReport reads it, then that notice is neither retried nor raised", () => {
  throw new Error("empty case 5 of report: the first task of development fills it");
});

test("Given a failed report with a last text and one sent notice open, when takeReport reads it, then raiseOpen is called with that id and raiseTrouble once with a text that holds the status and the agent's last text", () => {
  throw new Error("empty case 6 of report: the first task of development fills it");
});

test("Given a stopped report with one sent notice open, when takeReport reads it, then raiseOpen is called with that id and raiseTrouble once with a text that holds the status", () => {
  throw new Error("empty case 7 of report: the first task of development fills it");
});

test("Given scripts.open rejecting, when takeReport reads a report, then the report is still consumed and raiseTrouble is called once with a text that holds the script's message", () => {
  throw new Error("empty case 8 of report: the first task of development fills it");
});

test("Given any report, when takeReport reads it, then session.append, prompt.submit, and ui.notify are never called", () => {
  throw new Error("empty case 9 of report: the first task of development fills it");
});
