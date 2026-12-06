// Which files the pull request of the branch checked out changes, which the page lists in PR mode,
// and where its diff starts. The command table runs it as `bun scripts/pr.ts` in the session's
// working folder, with the command's parameters as JSON on its standard input, which it doesn't
// read, and takes what it writes to its standard output, as JSON, as the result.
//
// It writes `{ "base": <a commit's full hash>, "paths": [...] }`. `base` is where HEAD left the
// pull request's base branch, as GitHub's Files changed starts there: the merge base of HEAD and
// the remote branch that the local branch of that name follows, gh naming the base branch alone.
// `paths` are each file that differs between `base` and the working tree, git's files not yet added
// among them, but those that .gitignore leaves out, as tree lists them, by its path from the
// repository's top as it is, with none of git's quoting, whatever folder of it the session is in,
// once each, in order, a renamed file by its old path and its new. Where it can't tell them, as
// where the branch has no pull request, it writes why to its standard error and exits with 1.
import { rootOf } from "../server/root";

// GitHub CLI asks GitHub over the network, which may hang, and the page waits for the result.
const GH_TIMEOUT_MS = 10_000;

class Refusal extends Error {}

const root = rootOf();

// What git writes, run in the repository with `args`. Refuses with `why`, and git's words where it
// has some, where git fails.
function git(args: string[], why: string): string {
  const ran = Bun.spawnSync(["git", ...args], { cwd: root });
  if (ran.exitCode !== 0) {
    throw new Refusal([why, ran.stderr.toString().trim()].filter((part) => part !== "").join(": "));
  }
  return ran.stdout.toString();
}

// How gh ran to give the pull request's base branch.
function ghRan() {
  try {
    return Bun.spawnSync(["gh", "pr", "view", "--json", "baseRefName"], {
      cwd: root,
      timeout: GH_TIMEOUT_MS,
    });
  } catch (error) {
    /* istanbul ignore if -- Bun throws ENOENT alone where it starts no program */
    if ((error as { code?: string }).code !== "ENOENT") throw error;
    throw new Refusal(
      "gh, which names the pull request's base branch, isn't on the PATH: install GitHub CLI, as https://cli.github.com says",
    );
  }
}

// The name of the pull request's base branch, as gh gives it for the branch checked out.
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
  const name = (given as { baseRefName?: unknown } | undefined)?.baseRefName;
  if (typeof name !== "string" || name === "") {
    throw new Refusal(
      `gh named no base branch of the pull request, but wrote ${JSON.stringify(stdout.trim())}`,
    );
  }
  return name;
}

function pullRequestOf(): { base: string; paths: string[] } {
  const branch = baseBranch();
  // The remote branch is where the base stands as of the last fetch, where the local one may lag.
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
