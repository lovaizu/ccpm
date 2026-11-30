// Where the mod reads what the page's header shows of the session: the branch checked out from git,
// its pull request from GitHub CLI, and the context used from Claude Code.
import type { EngineInterface } from "claude-code";

// Also in the server, as server/session.ts's PullRequest and Session, which the mod can't import,
// as the server's code takes in Bun's types, which the mod runs without.
type PullRequest = { number: number; url: string; state: "open" | "closed" | "merged" };

/**
 * The session as the page's header shows it: whether a turn of the main conversation runs, the
 * branch checked out, its pull request, and the percentage of the context used, each of the last
 * three left out where there's none to show.
 */
export type Session = {
  isBusy: boolean;
  branch?: string;
  pullRequest?: PullRequest;
  context?: number;
};

// GitHub CLI asks GitHub over the network, which may hang; the header waits no longer for it.
const GH_TIMEOUT_MS = 10_000;

// The state of a pull request as `gh pr view --json state` writes it, and as the header names it.
const STATES: Readonly<Record<string, PullRequest["state"]>> = {
  OPEN: "open",
  CLOSED: "closed",
  MERGED: "merged",
};

// The branch checked out, or undefined on a detached HEAD or outside a repository.
async function branchOf($: EngineInterface): Promise<string | undefined> {
  const ran = await $.process.run(["git", "branch", "--show-current"]);
  const branch = ran.stdout.trim();
  return ran.exitCode === 0 && branch !== "" ? branch : undefined;
}

// The pull request of the branch checked out, as GitHub CLI finds it, or undefined where the branch
// has none, GitHub CLI isn't installed or can't reach GitHub, or what it gives isn't a pull request.
async function pullRequestOf($: EngineInterface): Promise<PullRequest | undefined> {
  let ran: { exitCode: number; stdout: string };
  try {
    ran = await $.process.run(["gh", "pr", "view", "--json", "number,url,state"], {
      timeoutMs: GH_TIMEOUT_MS,
    });
  } catch {
    // gh isn't installed, or GitHub didn't answer in time: the header shows no pull request.
    return undefined;
  }
  if (ran.exitCode !== 0) return undefined;
  let given: { number?: unknown; url?: unknown; state?: unknown };
  try {
    given = JSON.parse(ran.stdout) as typeof given;
  } catch {
    return undefined;
  }
  const state = typeof given.state === "string" ? STATES[given.state] : undefined;
  const { number, url } = given;
  if (state === undefined || typeof number !== "number" || typeof url !== "string") {
    return undefined;
  }
  return url.startsWith("https://") ? { number, url, state } : undefined;
}

/**
 * Gives what the header shows of the session but whether a turn runs: the branch checked out, its
 * pull request, and the percentage of the context used, each left out where there's none to show.
 */
export async function headerOf($: EngineInterface): Promise<Omit<Session, "isBusy">> {
  const branch = await branchOf($);
  const [pullRequest, usage] = await Promise.all([
    branch === undefined ? undefined : pullRequestOf($),
    $.session.usage(),
  ]);
  const context = usage.context.percent;
  return {
    ...(branch !== undefined && { branch }),
    ...(pullRequest !== undefined && { pullRequest }),
    ...(context !== undefined && { context }),
  };
}
