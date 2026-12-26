// How `gh` is asked.
import * as v from "../../packages/valibot.js";
import { hasCode } from "../../contract/message";
import { PULL_REQUEST_FIELDS, type PullRequest } from "../../contract/session";

/** `base` is the name of the pull request's base branch. */
export type GitHub = { pullRequest(): Promise<PullRequest & { base: string }> };

// Told apart by its code, as Domain takes of Infra its types alone.
class GitHubFailed extends Error {
  readonly code = "EGH";
}

// GitHub CLI asks GitHub over the network, which may hang, and the page waits for the answer.
const TIMEOUT_MS = 10_000;

const STATES = { OPEN: "open", CLOSED: "closed", MERGED: "merged" } as const;

// gh names the state in capitals.
const Answer = v.object({
  ...PULL_REQUEST_FIELDS,
  state: v.picklist(["OPEN", "CLOSED", "MERGED"]),
  baseRefName: v.pipe(v.string(), v.nonEmpty()),
});

function spawned(folder: string, timeout: number) {
  try {
    return Bun.spawn(["gh", "pr", "view", "--json", "baseRefName,number,url,state"], {
      cwd: folder,
      env: process.env,
      stdout: "pipe",
      stderr: "pipe",
      timeout,
    });
  } catch (error) {
    throw new GitHubFailed(
      hasCode(error, "ENOENT")
        ? "gh, which names the pull request's base branch, isn't on the PATH: install GitHub CLI, as https://cli.github.com says"
        : `gh can't be started: ${String(error)}`,
    );
  }
}

function answerIn(stdout: string): v.InferOutput<typeof Answer> {
  let given: unknown;
  try {
    given = JSON.parse(stdout);
  } catch {
    given = undefined;
  }
  const answer = v.safeParse(Answer, given);
  if (answer.success) return answer.output;
  throw new GitHubFailed(
    `gh named no pull request with its base branch, number, URL, and state, but wrote ${JSON.stringify(stdout.trim())}`,
  );
}

export function githubIn(folder: string, timeoutMs = TIMEOUT_MS): GitHub {
  return {
    async pullRequest() {
      const ran = spawned(folder, timeoutMs);
      const [stdout, stderr, exitCode] = await Promise.all([
        new Response(ran.stdout).text(),
        new Response(ran.stderr).text(),
        ran.exited,
      ]);
      if (ran.signalCode === "SIGTERM") {
        throw new GitHubFailed(
          `gh didn't name the pull request's base branch within ${timeoutMs / 1000} seconds`,
        );
      }
      if (exitCode !== 0) {
        throw new GitHubFailed(`gh can't name the pull request's base branch: ${stderr.trim()}`);
      }
      const { baseRefName, number, url, state } = answerIn(stdout);
      return { base: baseRefName, number, url, state: STATES[state] };
    },
  };
}
