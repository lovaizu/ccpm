import { expect, test } from "bun:test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { GIT_ENV, newFolder, newRepository } from "../folders";
import { runScript } from "./scripts";

test("Given a repository with files held, files not yet added, an ignored file, and the session in a folder of it, when tree runs, then it writes each file but the ignored one by its path from the top, once each, in order", () => {
  const top = newRepository();
  mkdirSync(join(top, "docs"));
  writeFileSync(join(top, "b.md"), "");
  writeFileSync(join(top, "docs", "a b.md"), "");
  writeFileSync(join(top, ".gitignore"), "ignored.log\n");
  writeFileSync(join(top, "ignored.log"), "");
  Bun.spawnSync(["git", "add", "b.md", ".gitignore"], { cwd: top, env: GIT_ENV });
  writeFileSync(join(top, "a.md"), "");
  expect(runScript("tree", join(top, "docs"), "{}", GIT_ENV)).toEqual({
    exitCode: 0,
    stdout: '{"paths":[".gitignore","a.md","b.md","docs/a b.md"]}\n',
    stderr: "",
  });
});

test("Given a file in conflict, which the index holds once for each side, when tree runs, then it writes the file once", () => {
  const top = newRepository();
  const git = (...args: string[]) =>
    Bun.spawnSync(["git", "-c", "user.name=t", "-c", "user.email=t@t", ...args], {
      cwd: top,
      env: GIT_ENV,
    });
  writeFileSync(join(top, "a.md"), "base\n");
  git("add", "a.md");
  git("commit", "-q", "-m", "base");
  git("checkout", "-q", "-b", "other");
  writeFileSync(join(top, "a.md"), "other\n");
  git("commit", "-q", "-am", "other");
  git("checkout", "-q", "-");
  writeFileSync(join(top, "a.md"), "mine\n");
  git("commit", "-q", "-am", "mine");
  git("merge", "-q", "other");
  expect(runScript("tree", top, "{}", GIT_ENV)).toEqual({
    exitCode: 0,
    stdout: '{"paths":["a.md"]}\n',
    stderr: "",
  });
});

test("Given a folder in no repository, when tree runs, then it exits with 1, naming the folder and git's words", () => {
  const folder = newFolder();
  const ran = runScript("tree", folder, "{}", { ...GIT_ENV, GIT_CEILING_DIRECTORIES: folder });
  expect(ran).toEqual({
    exitCode: 1,
    stdout: "",
    stderr: `spot: tree: git can't list the files of ${folder}: fatal: not a git repository (or any of the parent directories): .git\n`,
  });
});
