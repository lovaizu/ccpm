import { expect, test } from "bun:test";
import { mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { GIT_ENV, newRepository } from "../folders";
import { runScript } from "./scripts";

function run(top: string, params: unknown) {
  return runScript("file", top, JSON.stringify(params), GIT_ENV);
}

test("Given a file whose lines end in LF and CRLF, with the session in a folder of the repository, when file reads it by its path from the top, then it writes each line without its ending", () => {
  const top = newRepository();
  mkdirSync(join(top, "docs"));
  writeFileSync(join(top, "docs", "a.md"), "one\r\ntwo\n\nfour\n");
  expect(runScript("file", join(top, "docs"), '{"path":"docs/a.md"}', GIT_ENV)).toEqual({
    exitCode: 0,
    stdout: '{"lines":["one","two","","four"]}\n',
    stderr: "",
  });
});

test("Given a file whose last line has no ending, when file reads it, then it writes that line too", () => {
  const top = newRepository();
  writeFileSync(join(top, "a.txt"), "one\ntwo");
  expect(run(top, { path: "a.txt" })).toEqual({
    exitCode: 0,
    stdout: '{"lines":["one","two"]}\n',
    stderr: "",
  });
});

test("Given an empty file, when file reads it, then it writes no line", () => {
  const top = newRepository();
  writeFileSync(join(top, "a.txt"), "");
  expect(run(top, { path: "a.txt" })).toEqual({
    exitCode: 0,
    stdout: '{"lines":[]}\n',
    stderr: "",
  });
});

test("Given a file of 1 MiB, when file reads it, then it writes its line", () => {
  const top = newRepository();
  writeFileSync(join(top, "a.txt"), "a".repeat(1024 * 1024));
  expect(run(top, { path: "a.txt" })).toEqual({
    exitCode: 0,
    stdout: `${JSON.stringify({ lines: ["a".repeat(1024 * 1024)] })}\n`,
    stderr: "",
  });
});

test("Given a file of 1 MiB and a byte, when file reads it, then it exits with 1, naming its size and the most", () => {
  const top = newRepository();
  writeFileSync(join(top, "a.txt"), "a".repeat(1024 * 1024 + 1));
  expect(run(top, { path: "a.txt" })).toEqual({
    exitCode: 1,
    stdout: "",
    stderr: "spot: file: a.txt holds 1048577 bytes; spot shows files of at most 1048576\n",
  });
});

test("Given a file with a NUL among its first 8000 bytes, when file reads it, then it exits with 1, naming a binary file", () => {
  const top = newRepository();
  writeFileSync(join(top, "a.bin"), `${"a".repeat(7999)}\0`);
  expect(run(top, { path: "a.bin" })).toEqual({
    exitCode: 1,
    stdout: "",
    stderr: "spot: file: a.bin is a binary file; spot shows text files only\n",
  });
});

test("Given a file whose first NUL comes after 8000 bytes, when file reads it, then it writes its lines", () => {
  const top = newRepository();
  writeFileSync(join(top, "a.txt"), `${"a".repeat(8000)}\0`);
  expect(run(top, { path: "a.txt" })).toEqual({
    exitCode: 0,
    stdout: `${JSON.stringify({ lines: [`${"a".repeat(8000)}\0`] })}\n`,
    stderr: "",
  });
});

test("Given parameters that aren't JSON, when file reads them, then it exits with 1, naming JSON", () => {
  expect(runScript("file", newRepository(), "{", GIT_ENV)).toEqual({
    exitCode: 1,
    stdout: "",
    stderr: "spot: file: the parameters must be JSON\n",
  });
});

test("Given null as the parameters, when file reads them, then it exits with 1, naming the path's form and undefined", () => {
  expect(runScript("file", newRepository(), "null", GIT_ENV)).toEqual({
    exitCode: 1,
    stdout: "",
    stderr:
      'spot: file: "path" must be the path of a file from the repository\'s top, such as "README.md", not undefined\n',
  });
});

test("Given an empty path, when file reads it, then it exits with 1, naming the path's form", () => {
  expect(run(newRepository(), { path: "" })).toEqual({
    exitCode: 1,
    stdout: "",
    stderr:
      'spot: file: "path" must be the path of a file from the repository\'s top, such as "README.md", not ""\n',
  });
});

test("Given an absolute path, when file reads it, then it exits with 1, naming the path's form and the path", () => {
  expect(run(newRepository(), { path: "/etc/passwd" })).toEqual({
    exitCode: 1,
    stdout: "",
    stderr:
      'spot: file: "path" must be the path of a file from the repository\'s top, such as "README.md", not "/etc/passwd"\n',
  });
});

test("Given no file at the path, when file reads it, then it exits with 1, naming the path and the repository", () => {
  const top = newRepository();
  expect(run(top, { path: "none.md" })).toEqual({
    exitCode: 1,
    stdout: "",
    stderr: `spot: file: none.md is no file of ${top}\n`,
  });
});

test("Given a link that leads outside the repository, when file reads it, then it exits with 1, naming it outside", () => {
  const top = newRepository();
  writeFileSync(join(top, "..", "secret"), "s");
  symlinkSync(join(top, "..", "secret"), join(top, "link"));
  expect(run(top, { path: "link" })).toEqual({
    exitCode: 1,
    stdout: "",
    stderr: `spot: file: link lies outside ${top}\n`,
  });
});

test("Given a path through a file as if it were a folder, when file reads it, then it stops with the read's error", () => {
  const top = newRepository();
  writeFileSync(join(top, "a.md"), "");
  const ran = run(top, { path: "a.md/b" });
  expect([ran.exitCode, ran.stdout, ran.stderr.includes("ENOTDIR")]).toEqual([1, "", true]);
});
