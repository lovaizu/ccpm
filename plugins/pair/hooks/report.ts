// What the end of the notice agent means for the notices that it left open.
import type { AgentReportInput, AgentReportResult } from "claude-code";
import type { Handover } from "./handover";
import type { Engine, Notice } from "./kinds";
import { NOTICE_AGENT } from "./notice-agent";
import type { Scripts } from "./scripts";

const CONSUMED =
  "pairbell took the notice agent's report, which holds nothing for the conversation";

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function raiseOpenOnes(scripts: Scripts, notices: Notice[]): Promise<void> {
  if (notices.length > 0) await scripts.raiseOpen(notices.map((notice) => notice.id));
}

async function settle(
  report: AgentReportInput,
  openSent: Notice[],
  handover: Handover,
  scripts: Scripts,
): Promise<void> {
  if (report.status !== "completed") {
    await raiseOpenOnes(scripts, openSent);
    const last = report.text.trim() === "" ? "" : ` It had written: ${report.text.trim()}`;
    await scripts.raiseTrouble(
      `The notice agent ${report.status} before it settled each notice.${last}`,
    );
    return;
  }
  const retried = handover.retriedIds();
  const toRetry = openSent.filter((notice) => !retried.includes(notice.id));
  await raiseOpenOnes(
    scripts,
    openSent.filter((notice) => retried.includes(notice.id)),
  );
  if (toRetry.length === 0) return;
  const given = await handover.retry(toRetry);
  if (!given.isGiven) {
    await scripts.raiseOpen(given.leftIds);
    await scripts.raiseTrouble(`The notice agent couldn't take a notice again: ${given.why}`);
  }
}

export async function takeReport(
  $: Engine,
  report: AgentReportInput,
  handover: Handover,
  scripts: Scripts,
): Promise<AgentReportResult | undefined> {
  if (report.subagentType !== NOTICE_AGENT) return undefined;
  const sent = handover.sentIds();
  handover.ended();
  try {
    const open = await scripts.open();
    await settle(
      report,
      open.filter((notice) => sent.includes(notice.id)),
      handover,
      scripts,
    );
  } catch (error) {
    await scripts
      .raiseTrouble(`pairbell couldn't settle after the notice agent ended: ${messageOf(error)}`)
      .catch((again: unknown) =>
        $.ui.toast(
          `pair: the notice agent ended and pairbell couldn't say so: ${messageOf(again)}`,
        ),
      );
  }
  return { consumed: CONSUMED };
}
