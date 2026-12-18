// The cases of hooks/report.ts, run by `bun test`.
import { expect, test } from "bun:test";
import type { AgentReportInput } from "claude-code";
import { takeReport } from "../../../../plugins/pair/hooks/report";
import { fakeEngine } from "./fake";

const notice = (id: string) => ({ id, line: `{"id":"${id}"}` });

function reportOf(
  status: "completed" | "failed" | "stopped",
  text = "",
  subagentType = "pair:notice-agent",
) {
  const report: AgentReportInput = {
    agentId: "agent-1",
    subagentType,
    provider: { plugin: "pair", tier: "user" },
    status,
    text,
  };
  return report;
}

/** The handover and the scripts as takeReport meets them, with what each was asked kept. */
function partsOf(sent: string[], retried: string[], open: string[]) {
  const calls: string[] = [];
  const retries: string[][] = [];
  const raised: string[][] = [];
  const troubles: string[] = [];
  const handover = {
    give: () => Promise.resolve({ isGiven: true as const }),
    retry: (notices: { id: string }[]) => {
      retries.push(notices.map((each) => each.id));
      return Promise.resolve({ isGiven: true as const });
    },
    sentIds: () => sent,
    retriedIds: () => retried,
    ended: () => {
      calls.push("ended");
    },
    isBusy: () => false,
  };
  const scripts = {
    open: () => Promise.resolve(open.map(notice)),
    raiseOpen: (ids: string[]) => {
      raised.push(ids);
      return Promise.resolve();
    },
    raiseTrouble: (text: string) => {
      troubles.push(text);
      return Promise.resolve();
    },
  };
  return { handover, scripts, calls, retries, raised, troubles };
}

test("Given a report of an agent that is not the notice agent, when takeReport reads it, then it gives undefined, and handover, scripts, and the engine are called for nothing", async () => {
  const fake = fakeEngine();
  const parts = partsOf(["a"], [], ["a"]);
  const taken = await takeReport(
    fake.engine,
    reportOf("completed", "", "Explore"),
    parts.handover,
    parts.scripts,
  );
  expect(taken).toBeUndefined();
  expect(parts.calls).toEqual([]);
  expect(parts.retries).toEqual([]);
  expect(parts.raised).toEqual([]);
  expect(fake.runs).toEqual([]);
});

test("Given a completed report, no sent notice open, when takeReport reads it, then it gives { consumed } with a reason naming pairbell, ended was called, and nothing was retried or raised", async () => {
  const fake = fakeEngine();
  const parts = partsOf(["a"], [], []);
  const taken = await takeReport(fake.engine, reportOf("completed"), parts.handover, parts.scripts);
  expect(taken?.consumed).toContain("pairbell");
  expect(parts.calls).toEqual(["ended"]);
  expect(parts.retries).toEqual([]);
  expect(parts.raised).toEqual([]);
});

test("Given a completed report, one sent notice open that was never retried, when takeReport reads it, then that notice is retried by handover.retry once, nothing is raised, and the report is consumed", async () => {
  const fake = fakeEngine();
  const parts = partsOf(["a", "b"], [], ["a"]);
  const taken = await takeReport(fake.engine, reportOf("completed"), parts.handover, parts.scripts);
  expect(parts.retries).toEqual([["a"]]);
  expect(parts.raised).toEqual([]);
  expect(taken?.consumed).toBeDefined();
});

test("Given a completed report, a sent notice open that was retried before, when takeReport reads it, then raiseOpen is called with exactly that id, as the notice came, and the other ids are left alone", async () => {
  const fake = fakeEngine();
  const parts = partsOf(["a", "b"], ["a"], ["a", "b"]);
  await takeReport(fake.engine, reportOf("completed"), parts.handover, parts.scripts);
  expect(parts.raised).toEqual([["a"]]);
  expect(parts.retries).toEqual([["b"]]);
});

test("Given a completed report, an open notice that was never sent to this agent, when takeReport reads it, then that notice is neither retried nor raised", async () => {
  const fake = fakeEngine();
  const parts = partsOf(["a"], [], ["a", "z"]);
  await takeReport(fake.engine, reportOf("completed"), parts.handover, parts.scripts);
  expect(parts.retries).toEqual([["a"]]);
  expect(parts.raised).toEqual([]);
});

test("Given a failed report with a last text and one sent notice open, when takeReport reads it, then raiseOpen is called with that id and raiseTrouble once with a text that holds the status and the agent's last text", async () => {
  const fake = fakeEngine();
  const parts = partsOf(["a"], [], ["a"]);
  const taken = await takeReport(
    fake.engine,
    reportOf("failed", "I ran out of turns"),
    parts.handover,
    parts.scripts,
  );
  expect(parts.raised).toEqual([["a"]]);
  expect(parts.troubles).toHaveLength(1);
  expect(parts.troubles[0]).toContain("failed");
  expect(parts.troubles[0]).toContain("I ran out of turns");
  expect(taken?.consumed).toBeDefined();
});

test("Given a stopped report with one sent notice open, when takeReport reads it, then raiseOpen is called with that id and raiseTrouble once with a text that holds the status", async () => {
  const fake = fakeEngine();
  const parts = partsOf(["a"], [], ["a"]);
  await takeReport(fake.engine, reportOf("stopped"), parts.handover, parts.scripts);
  expect(parts.raised).toEqual([["a"]]);
  expect(parts.troubles).toHaveLength(1);
  expect(parts.troubles[0]).toContain("stopped");
});

test("Given scripts.open rejecting, when takeReport reads a report, then the report is still consumed and raiseTrouble is called once with a text that holds the script's message", async () => {
  const fake = fakeEngine();
  const parts = partsOf(["a"], [], []);
  parts.scripts.open = () => Promise.reject(new Error("notice list said no"));
  const taken = await takeReport(fake.engine, reportOf("completed"), parts.handover, parts.scripts);
  expect(taken?.consumed).toBeDefined();
  expect(parts.troubles).toHaveLength(1);
  expect(parts.troubles[0]).toContain("notice list said no");
});

test("Given any report, when takeReport reads it, then session.append, prompt.submit, and ui.notify are never called", async () => {
  const fake = fakeEngine();
  for (const status of ["completed", "failed", "stopped"] as const) {
    const parts = partsOf(["a"], ["a"], ["a"]);
    await takeReport(fake.engine, reportOf(status, "text"), parts.handover, parts.scripts);
  }
  expect(fake.appended).toEqual([]);
  expect(fake.toasts).toEqual([]);
  expect(fake.runs).toEqual([]);
});
