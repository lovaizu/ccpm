// Which files the pull request of the branch checked out changes, which the page lists in PR mode,
// and where its diff starts, as a script of hooks/commands.ts's table.
import * as v from "../packages/valibot.js";
import { hasCode } from "../contract/message";
import type { PullRequestFiles } from "../contract/reads";
import { rootOf } from "../server/root";

// GitHub CLI asks GitHub over the network, which may hang, and the page waits for the result.
const GH_TIMEOUT_MS = 10_000;

class Refusal extends Error {}

const root = rootOf();

function git(args: string[], why: string): string {
  const ran = Bun.spawnSync(["git", ...args], { cwd: root });
  if (ran.exitCode !== 0) {
    throw new Refusal([why, ran.stderr.toString().trim()].filter((part) => part !== "").join(": "));
  }
  return ran.stdout.toString();
}

function ghRan() {
  try {
    return Bun.spawnSync(["gh", "pr", "view", "--json", "baseRefName"], {
      cwd: root,
      timeout: GH_TIMEOUT_MS,
    });
  } catch (error) {
    /* istanbul ignore if -- Bun throws ENOENT alone where it starts no program */
    if (!hasCode(error, "ENOENT")) throw error;
    throw new Refusal(
      "gh, which names the pull request's base branch, isn't on the PATH: install GitHub CLI, as https://cli.github.com says",
    );
  }
}

function baseBranch(): string {
  const ran = ghRan();
  if (ran.exitedDueToTimeout) {
    throw new Refusal(
      `gh didn't name the pull request's base branch within ${GH_TIMEOUT_MS / 1000} seconds`,
    );
  }
  const stdout = ran.stdout.toString();
  if (ran.exitCode !== 0) {
    throw new Refusal(
      `gh can't name the pull request's base branch: ${ran.stderr.toString().trim()}`,
    );
  }
  let given: unknown;
  try {
    given = JSON.parse(stdout);
  } catch {
    given = undefined;
  }
  const named = v.safeParse(v.object({ baseRefName: v.pipe(v.string(), v.nonEmpty()) }), given);
  if (!named.success) {
    throw new Refusal(
      `gh named no base branch of the pull request, but wrote ${JSON.stringify(stdout.trim())}`,
    );
  }
  return named.output.baseRefName;
}

function pullRequestOf(): PullRequestFiles {
  const branch = baseBranch();
  // GitHub's Files changed starts at the merge base. The remote branch is where the base stands as
  // of the last fetch, where the local one may lag.
  const upstream = `${branch}@{upstream}`;
  const base = git(
    ["merge-base", "HEAD", upstream],
    `git finds no commit where HEAD left ${upstream}, the remote branch that the pull request's base branch ${branch} follows`,
  ).trim();
  // -z keeps each path as it is, where git would quote one with an unusual character.
  // --no-renames lists a renamed file by both its paths, as each opens as a diff of its own.
  const changed = git(
    ["diff", "--name-only", "-z", "--no-renames", base],
    `git can't list the files changed since ${base}`,
  );
  // git diff leaves out the files git doesn't hold yet, which a fix may have just made.
  // scripts/diff.ts runs these two commands on one path too, to tell a file from a folder and to
  // find a file that git doesn't hold yet, so that a change to them changes both.
  const added = git(
    ["ls-files", "-z", "--others", "--exclude-standard"],
    "git can't list the files it doesn't hold yet",
  );
  return {
    base,
    // A file taken out of the index alone, by `git rm --cached`, is in both lists.
    paths: [...new Set(`${changed}${added}`.split("\0"))].filter((path) => path !== "").sort(),
  };
}

try {
  console.log(JSON.stringify(pullRequestOf()));
} catch (error) {
  /* istanbul ignore if -- gh and git refuse by Refusal alone */
  if (!(error instanceof Refusal)) throw error;
  console.error(`spot: pr: ${error.message}`);
  process.exit(1);
}
