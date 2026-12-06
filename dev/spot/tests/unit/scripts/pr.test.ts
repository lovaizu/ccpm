import { expect, test } from "bun:test";
import { mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { GIT_ENV, newFolder, newRepository } from "../folders";
import { ghAnswering, ghHanging, ghMissing } from "./gh";
import { runScript } from "./scripts";

// Runs git in `folder`, as a user with a name, and gives what it wrote.
function git(folder: string, ...args: string[]): string {
  const ran = Bun.spawnSync(["git", "-c", "user.name=t", "-c", "user.email=t@t", ...args], {
    cwd: folder,
    env: GIT_ENV,
  });
  if (ran.exitCode !== 0) throw new Error(ran.stderr.toString());
  return ran.stdout.toString().trim();
}

/**
 * Gives a clone, whose main follows origin's main, of a repository whose main holds kept.md,
 * gone.md and old.md, checked out on the branch feature, which changes nothing yet, with where
 * feature left main.
 */
function newClone(): { top: string; origin: string; base: string } {
  const origin = newRepository();
  for (const name of ["kept.md", "gone.md", "old.md"]) writeFileSync(join(origin, name), "one\n");
  git(origin, "add", ".");
  git(origin, "commit", "-q", "-m", "base");
  git(origin, "branch", "-M", "main");
  const top = join(newFolder(), "clone");
  git(origin, "clone", "-q", origin, top);
  git(top, "checkout", "-q", "-b", "feature");
  return { top, origin, base: git(top, "rev-parse", "HEAD") };
}

function run(top: string, env: Record<string, string> = ghAnswering("an open pull request")) {
  return runScript("pr", top, "{}", { ...GIT_ENV, ...env });
}

test("Given a branch that changes a file in a commit, adds one, removes one, and changes one in the working tree alone, when pr runs, then it writes where the branch left main and each of those files, in order", () => {
  const { top, base } = newClone();
  writeFileSync(join(top, "kept.md"), "two\n");
  writeFileSync(join(top, "new.md"), "one\n");
  rmSync(join(top, "gone.md"));
  git(top, "add", "-A");
  git(top, "commit", "-q", "-m", "feature");
  writeFileSync(join(top, "old.md"), "two\n");
  expect(run(top)).toEqual({
    exitCode: 0,
    stdout: `${JSON.stringify({ base, paths: ["gone.md", "kept.md", "new.md", "old.md"] })}\n`,
    stderr: "",
  });
});

test("Given a file that git doesn't hold yet and one that .gitignore leaves out, when pr runs, then it writes the one git doesn't hold yet alone", () => {
  const { top, base } = newClone();
  writeFileSync(join(top, ".gitignore"), "ignored.md\n");
  writeFileSync(join(top, "ignored.md"), "one\n");
  writeFileSync(join(top, "untracked.md"), "one\n");
  expect(run(top)).toEqual({
    exitCode: 0,
    stdout: `${JSON.stringify({ base, paths: [".gitignore", "untracked.md"] })}\n`,
    stderr: "",
  });
});

test("Given a file taken out of git's index but kept in the working tree, which git lists as removed and as not held yet, when pr runs, then it writes the file once", () => {
  const { top, base } = newClone();
  git(top, "rm", "-q", "--cached", "kept.md");
  expect(run(top)).toEqual({
    exitCode: 0,
    stdout: `${JSON.stringify({ base, paths: ["kept.md"] })}\n`,
    stderr: "",
  });
});

test("Given a changed file in a folder and the session in another folder of the repository, when pr runs, then it writes the file by its path from the top", () => {
  const { top, base } = newClone();
  mkdirSync(join(top, "docs"));
  mkdirSync(join(top, "elsewhere"));
  writeFileSync(join(top, "docs", "guide.md"), "one\n");
  writeFileSync(join(top, "elsewhere", "other.md"), "one\n");
  git(top, "add", "-A");
  git(top, "commit", "-q", "-m", "docs");
  expect(run(join(top, "elsewhere"))).toEqual({
    exitCode: 0,
    stdout: `${JSON.stringify({ base, paths: ["docs/guide.md", "elsewhere/other.md"] })}\n`,
    stderr: "",
  });
});

test("Given a changed file whose path holds a space, a quote, and a letter past ASCII, which git would quote, when pr runs, then it writes the path as it is", () => {
  const { top, base } = newClone();
  writeFileSync(join(top, 'my "file" é.md'), "one\n");
  git(top, "add", "-A");
  git(top, "commit", "-q", "-m", "unusual");
  expect(run(top)).toEqual({
    exitCode: 0,
    stdout: `${JSON.stringify({ base, paths: ['my "file" é.md'] })}\n`,
    stderr: "",
  });
});

test("Given main moved on past where the branch left it, when pr runs, then it writes where the branch left main, and none of the files that main changed since", () => {
  const { top, origin, base } = newClone();
  writeFileSync(join(origin, "kept.md"), "main's\n");
  git(origin, "commit", "-q", "-am", "main moves on");
  git(top, "fetch", "-q");
  writeFileSync(join(top, "old.md"), "two\n");
  expect(run(top)).toEqual({
    exitCode: 0,
    stdout: `${JSON.stringify({ base, paths: ["old.md"] })}\n`,
    stderr: "",
  });
});

test("Given a file renamed on the branch, when pr runs, then it writes its old path and its new path", () => {
  const { top, base } = newClone();
  renameSync(join(top, "old.md"), join(top, "renamed.md"));
  git(top, "add", "-A");
  git(top, "commit", "-q", "-m", "rename");
  expect(run(top)).toEqual({
    exitCode: 0,
    stdout: `${JSON.stringify({ base, paths: ["old.md", "renamed.md"] })}\n`,
    stderr: "",
  });
});

test("Given a branch that changes nothing yet, when pr runs, then it writes where the branch left main and no file", () => {
  const { top, base } = newClone();
  expect(run(top)).toEqual({
    exitCode: 0,
    stdout: `${JSON.stringify({ base, paths: [] })}\n`,
    stderr: "",
  });
});

test("Given a branch that no pull request comes from, when pr runs, then it exits with 1, giving gh's words", () => {
  const { top } = newClone();
  expect(run(top, ghAnswering("a branch with no pull request"))).toEqual({
    exitCode: 1,
    stdout: "",
    stderr: `spot: pr: gh can't name the pull request's base branch: no pull requests found for branch "no-pr-here"\n`,
  });
});

test("Given gh that writes no JSON, when pr runs, then it exits with 1, quoting what gh wrote", () => {
  const { top } = newClone();
  expect(run(top, ghAnswering("an open pull request", { stdout: "main\n" }))).toEqual({
    exitCode: 1,
    stdout: "",
    stderr: `spot: pr: gh named no base branch of the pull request, but wrote "main"\n`,
  });
});

test("Given gh that names an empty base branch, when pr runs, then it exits with 1, quoting what gh wrote", () => {
  const { top } = newClone();
  const stdout = '{"baseRefName":""}\n';
  expect(run(top, ghAnswering("an open pull request", { stdout }))).toEqual({
    exitCode: 1,
    stdout: "",
    stderr: `spot: pr: gh named no base branch of the pull request, but wrote "{\\"baseRefName\\":\\"\\"}"\n`,
  });
});

test("Given no gh on the PATH, when pr runs, then it exits with 1, saying that gh names the base branch", () => {
  const { top } = newClone();
  expect(run(top, ghMissing())).toEqual({
    exitCode: 1,
    stdout: "",
    stderr: `spot: pr: gh, which names the pull request's base branch, isn't on the PATH: install GitHub CLI, as https://cli.github.com says\n`,
  });
});

test("Given gh that answers nothing, when pr runs, then it exits with 1 after 10 seconds, saying that gh didn't answer", () => {
  const { top } = newClone();
  expect(run(top, ghHanging())).toEqual({
    exitCode: 1,
    stdout: "",
    stderr: "spot: pr: gh didn't name the pull request's base branch within 10 seconds\n",
  });
});

test("Given a base branch that follows no remote branch, when pr runs, then it exits with 1, naming the branch and giving git's words", () => {
  const { top } = newClone();
  git(top, "branch", "--unset-upstream", "main");
  expect(run(top)).toEqual({
    exitCode: 1,
    stdout: "",
    stderr:
      "spot: pr: git finds no commit where HEAD left main@{upstream}, the remote branch that the pull request's base branch main follows: fatal: no upstream configured for branch 'main'\n",
  });
});

test("Given a base branch with no local branch of its name, when pr runs, then it exits with 1, naming the branch and giving git's words", () => {
  const { top } = newClone();
  git(top, "branch", "-q", "-D", "main");
  expect(run(top)).toEqual({
    exitCode: 1,
    stdout: "",
    stderr:
      "spot: pr: git finds no commit where HEAD left main@{upstream}, the remote branch that the pull request's base branch main follows: fatal: no such branch: 'main'\n",
  });
});

test("Given a base branch with no commit in common with the branch, when pr runs, then it exits with 1, naming the branch", () => {
  const { top } = newClone();
  git(top, "checkout", "-q", "--orphan", "alone");
  writeFileSync(join(top, "alone.md"), "one\n");
  git(top, "add", "alone.md");
  git(top, "commit", "-q", "-m", "alone");
  expect(run(top)).toEqual({
    exitCode: 1,
    stdout: "",
    stderr:
      "spot: pr: git finds no commit where HEAD left main@{upstream}, the remote branch that the pull request's base branch main follows\n",
  });
});
