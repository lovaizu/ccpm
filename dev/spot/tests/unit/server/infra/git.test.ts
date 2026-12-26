import { expect, test } from "bun:test";
import { mkdirSync, realpathSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gitIn } from "../../../../../../plugins/spot/server/infra/git";
import { committedRepository, git, newFolder, newRepository } from "../../folders";
import { rejected } from "../../thrown";
import { useEnv, useOwnGit } from "../env";

useOwnGit();

test("Given a folder inside a git repository, when git is asked from it, then its top is the repository's", () => {
  const top = newRepository();
  mkdirSync(join(top, "docs"));
  expect(gitIn(join(top, "docs")).top).toBe(top);
});

test("Given a folder in no git repository, when git is asked from it, then its top is the folder itself", () => {
  const folder = newFolder();
  useEnv({ GIT_CEILING_DIRECTORIES: folder });
  expect(gitIn(folder).top).toBe(realpathSync(folder));
});

test("Given a branch checked out, when the branch is asked, then it gives its name", async () => {
  const top = committedRepository({});
  git(top, "checkout", "-q", "-b", "feature");
  expect(await gitIn(top).branch()).toBe("feature");
});

test("Given a detached HEAD, when the branch is asked, then it gives none", async () => {
  const top = committedRepository({});
  git(top, "checkout", "-q", "--detach");
  expect(await gitIn(top).branch()).toBeUndefined();
});

test("Given a folder in no git repository, when the branch is asked, then it gives none", async () => {
  const folder = newFolder();
  useEnv({ GIT_CEILING_DIRECTORIES: folder });
  expect(await gitIn(folder).branch()).toBeUndefined();
});

test("Given no git on the PATH, when the branch is asked, then the error of starting it passes", async () => {
  const repository = gitIn(committedRepository({}));
  useEnv({ PATH: newFolder() });
  expect((await rejected(repository.branch()))?.message).toContain("git");
});

test("Given files held, not yet held, and left out by .gitignore, when the files are asked, then it gives all but those left out", async () => {
  const top = committedRepository({ "b.md": "", ".gitignore": "ignored.log\n" });
  writeFileSync(join(top, "ignored.log"), "");
  writeFileSync(join(top, "a b.md"), "");
  expect((await gitIn(top).files()).sort()).toEqual([".gitignore", "a b.md", "b.md"]);
});

test("Given a path with a wildcard's character, when what changed since a commit is asked for it, then it gives that path alone", async () => {
  const top = committedRepository({ "a*.txt": "one\n", "ab.txt": "one\n" });
  writeFileSync(join(top, "a*.txt"), "two\n");
  writeFileSync(join(top, "ab.txt"), "two\n");
  writeFileSync(join(top, "new.txt"), "");
  expect(await gitIn(top).changedSince("HEAD", "a*.txt")).toEqual({
    changed: ["a*.txt"],
    added: [],
  });
});

test("Given a changed file and one not yet held, when what changed since a commit is asked, then it gives each apart", async () => {
  const top = committedRepository({ "a.txt": "one\n" });
  writeFileSync(join(top, "a.txt"), "two\n");
  writeFileSync(join(top, "new.txt"), "");
  expect(await gitIn(top).changedSince("HEAD")).toEqual({
    changed: ["a.txt"],
    added: ["new.txt"],
  });
});

test("Given a branch that left main, when the merge base with main is asked, then it gives the commit where it left", async () => {
  const top = committedRepository({});
  git(top, "branch", "-M", "main");
  const left = git(top, "rev-parse", "HEAD");
  git(top, "checkout", "-q", "-b", "feature");
  git(top, "commit", "-q", "--allow-empty", "-m", "work");
  expect(await gitIn(top).mergeBase("main")).toBe(left);
});

test("Given a changed line, when the diff is asked, then it gives git's diff with a/ and b/", async () => {
  const top = committedRepository({ "a.txt": "one\n" });
  writeFileSync(join(top, "a.txt"), "two\n");
  expect((await gitIn(top).diff("HEAD", "a.txt")).toString()).toBe(
    "diff --git a/a.txt b/a.txt\nindex 5626abf..f719efd 100644\n--- a/a.txt\n+++ b/a.txt\n@@ -1 +1 @@\n-one\n+two\n",
  );
});

test("Given a change far from the file's other lines, when the diff is asked with the whole file, then every line is in it", async () => {
  const top = committedRepository({ "a.txt": "1\n2\n3\n4\n5\n6\n7\n8\n" });
  writeFileSync(join(top, "a.txt"), "one\n2\n3\n4\n5\n6\n7\n8\n");
  const diff = (await gitIn(top).diff("HEAD", "a.txt", "whole file")).toString();
  expect(diff.endsWith("@@ -1,8 +1,8 @@\n-1\n+one\n 2\n 3\n 4\n 5\n 6\n 7\n 8\n")).toBe(true);
});

test("Given a file that git doesn't hold, when it's diffed from nothing, then each of its lines is added", async () => {
  const top = committedRepository({});
  writeFileSync(join(top, "new.txt"), "one\n");
  expect((await gitIn(top).diffFromNothing("new.txt")).toString()).toBe(
    "diff --git a/new.txt b/new.txt\nnew file mode 100644\nindex 0000000..5626abf\n--- /dev/null\n+++ b/new.txt\n@@ -0,0 +1 @@\n+one\n",
  );
});

test("Given a commit that the repository doesn't hold, when its diff is asked, then it fails with git's words under the code EGIT", async () => {
  const top = committedRepository({ "a.txt": "one\n" });
  const base = "0".repeat(40);
  const failed = gitIn(top).diff(base, "a.txt");
  expect(await failed.catch((error: unknown) => error)).toMatchObject({
    code: "EGIT",
    message: `fatal: bad object ${base}`,
  });
});
