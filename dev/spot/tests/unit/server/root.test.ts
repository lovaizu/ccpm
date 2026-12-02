import { beforeEach, expect, test } from "bun:test";
import { mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { NoSuchFile, Outside, realPathOf, rootOf } from "../../../../../plugins/spot/server/root";
import { newFolder } from "../folders";
import { thrown } from "../thrown";

let folder: string;
beforeEach(() => {
  folder = newFolder();
});

function repository(): string {
  const top = join(folder, "repo");
  mkdirSync(join(top, "docs"), { recursive: true });
  Bun.spawnSync(["git", "init", "-q", top]);
  return top;
}

test("Given a folder inside a git repository, when rootOf finds the top, then it is the repository's top", () => {
  const top = repository();
  expect(rootOf(join(top, "docs"))).toBe(top);
});

test("Given a folder in no git repository, when rootOf finds the top, then it is the folder itself", () => {
  expect(rootOf(folder)).toBe(folder);
});

test("Given no folder named, when rootOf finds the top, then it starts from the working folder", () => {
  expect(rootOf()).toBe(rootOf(process.cwd()));
});

test("Given a file of the repository, when realPathOf reads its path, then it gives its real path", () => {
  const top = repository();
  writeFileSync(join(top, "docs", "a.md"), "");
  expect(realPathOf("docs/a.md", top)).toBe(join(top, "docs", "a.md"));
});

test("Given a link to a file of the repository, when realPathOf reads the link's path, then it gives the file's real path", () => {
  const top = repository();
  writeFileSync(join(top, "a.md"), "");
  symlinkSync(join(top, "a.md"), join(top, "link.md"));
  expect(realPathOf("link.md", top)).toBe(join(top, "a.md"));
});

test("Given no file at the path, when realPathOf reads it, then it refuses as NoSuchFile, naming the path and the repository", () => {
  const top = repository();
  expect(thrown(() => realPathOf("none.md", top))).toEqual({
    type: NoSuchFile,
    message: `none.md is no file of ${top}`,
  });
});

test("Given a folder at the path, when realPathOf reads it, then it refuses as NoSuchFile, naming a folder", () => {
  const top = repository();
  expect(thrown(() => realPathOf("docs", top))).toEqual({
    type: NoSuchFile,
    message: "docs is a folder, not a file",
  });
});

test("Given a path that leads up by .., when realPathOf reads it, then it refuses as Outside", () => {
  const top = repository();
  writeFileSync(join(folder, "secret"), "");
  expect(thrown(() => realPathOf("../secret", top))).toEqual({
    type: Outside,
    message: `../secret lies outside ${top}`,
  });
});

test("Given a link that leads outside the repository, when realPathOf reads it, then it refuses as Outside", () => {
  const top = repository();
  writeFileSync(join(folder, "secret"), "");
  symlinkSync(join(folder, "secret"), join(top, "link"));
  expect(thrown(() => realPathOf("link", top))).toEqual({
    type: Outside,
    message: `link lies outside ${top}`,
  });
});

test("Given a path through a file as if it were a folder, when realPathOf reads it, then the error of the read passes as it is", () => {
  const top = repository();
  writeFileSync(join(top, "a.md"), "");
  expect(thrown(() => realPathOf("a.md/b", top))).toEqual({
    type: Error,
    message: `ENOTDIR: not a directory, lstat '${top}/a.md/b'`,
  });
});
