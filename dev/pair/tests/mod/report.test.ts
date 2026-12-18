// The cases of hooks/report.ts, run by `claude plugin test`. Each body is a return marked
// TODO(rn@ccpm) until the first task of development fills it from its title; the kit has no skip.
import { test } from "claude-code/testing";

test("Given a report of an agent that is not the notice agent, when takeReport reads it, then it gives undefined, and handover, scripts, and the engine are called for nothing", () => {
  // TODO(rn@ccpm): the first task of development fills case 1 of report from its title.
  return;
});

test("Given a completed report, no sent notice open, when takeReport reads it, then it gives { consumed } with a reason naming pairbell, ended was called, and nothing was retried or raised", () => {
  // TODO(rn@ccpm): the first task of development fills case 2 of report from its title.
  return;
});

test("Given a completed report, one sent notice open that was never retried, when takeReport reads it, then that notice is retried by handover.retry once, nothing is raised, and the report is consumed", () => {
  // TODO(rn@ccpm): the first task of development fills case 3 of report from its title.
  return;
});

test("Given a completed report, a sent notice open that was retried before, when takeReport reads it, then raiseOpen is called with exactly that id, as the notice came, and the other ids are left alone", () => {
  // TODO(rn@ccpm): the first task of development fills case 4 of report from its title.
  return;
});

test("Given a completed report, an open notice that was never sent to this agent, when takeReport reads it, then that notice is neither retried nor raised", () => {
  // TODO(rn@ccpm): the first task of development fills case 5 of report from its title.
  return;
});

test("Given a failed report with a last text and one sent notice open, when takeReport reads it, then raiseOpen is called with that id and raiseTrouble once with a text that holds the status and the agent's last text", () => {
  // TODO(rn@ccpm): the first task of development fills case 6 of report from its title.
  return;
});

test("Given a stopped report with one sent notice open, when takeReport reads it, then raiseOpen is called with that id and raiseTrouble once with a text that holds the status", () => {
  // TODO(rn@ccpm): the first task of development fills case 7 of report from its title.
  return;
});

test("Given scripts.open rejecting, when takeReport reads a report, then the report is still consumed and raiseTrouble is called once with a text that holds the script's message", () => {
  // TODO(rn@ccpm): the first task of development fills case 8 of report from its title.
  return;
});

test("Given any report, when takeReport reads it, then session.append, prompt.submit, and ui.notify are never called", () => {
  // TODO(rn@ccpm): the first task of development fills case 9 of report from its title.
  return;
});
