// Where the mod reads what the page's header shows of the session.
import type { EngineInterface } from "claude-code";
import * as v from "../packages/valibot.js";
import { PULL_REQUEST_FIELDS, type PullRequest, type Session } from "../server/session";

// GitHub CLI asks GitHub over the network, which may hang; the header waits no longer for it.
const GH_TIMEOUT_MS = 10_000;

const GH_STATES = { OPEN: "open", CLOSED: "closed", MERGED: "merged" } as const;

// gh names the state in capitals.
const GhPullRequest = v.pipe(
  v.object({ ...PULL_REQUEST_FIELDS, state: v.picklist(["OPEN", "CLOSED", "MERGED"]) }),
  v.transform((given) => ({ ...given, state: GH_STATES[given.state] })),
);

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
  let given: unknown;
  try {
    given = JSON.parse(ran.stdout);
  } catch {
    return undefined;
  }
  // The header shows no pull request where gh names none that it can show.
  const read = v.safeParse(GhPullRequest, given);
  return read.success ? read.output : undefined;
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
