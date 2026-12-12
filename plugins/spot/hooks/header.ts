// Where the mod reads what the page's header shows of the session.
import type { EngineInterface } from "claude-code";
import { isPullRequest, type PullRequest, type Session } from "../server/session";

// GitHub CLI asks GitHub over the network, which may hang; the header waits no longer for it.
const GH_TIMEOUT_MS = 10_000;

const GH_STATES: Readonly<Record<string, PullRequest["state"]>> = {
  OPEN: "open",
  CLOSED: "closed",
  MERGED: "merged",
};

async function branchOf($: EngineInterface): Promise<string | undefined> {
  const ran = await $.process.run(["git", "branch", "--show-current"]);
  const branch = ran.stdout.trim();
  return ran.exitCode === 0 && branch !== "" ? branch : undefined;
}

async function pullRequestOf($: EngineInterface): Promise<PullRequest | undefined> {
  let ran: { exitCode: number; stdout: string };
  try {
    ran = await $.process.run(["gh", "pr", "view", "--json", "number,url,state"], {
      timeoutMs: GH_TIMEOUT_MS,
    });
  } catch {
    // gh isn't installed, or GitHub didn't answer in time.
    return undefined;
  }
  if (ran.exitCode !== 0) return undefined;
  let given: { number?: unknown; url?: unknown; state?: unknown };
  try {
    given = JSON.parse(ran.stdout) as typeof given;
  } catch {
    return undefined;
  }
  const state = typeof given.state === "string" ? GH_STATES[given.state] : undefined;
  const pullRequest = { number: given.number, url: given.url, state };
  return isPullRequest(pullRequest) ? pullRequest : undefined;
}

export async function headerOf($: EngineInterface): Promise<Omit<Session, "isBusy">> {
  const branch = await branchOf($);
  const [pullRequest, usage] = await Promise.all([
    branch === undefined ? undefined : pullRequestOf($),
    $.session.usage(),
  ]);
  const { tokens, window, percent } = usage.context;
  const context =
    tokens === undefined || percent === undefined ? undefined : { tokens, window, percent };
  return {
    ...(branch !== undefined && { branch }),
    ...(pullRequest !== undefined && { pullRequest }),
    ...(context !== undefined && { context }),
  };
}
