import { expect, test } from "bun:test";
import { chmodSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { GIT_ENV, git, newRepository } from "../folders";
import { runScript } from "./scripts";

/**
 * Gives a repository whose first commit, `base`, holds each file of `files` by its path and text,
 * as where the branch left the pull request's base branch.
 */
function newBase(files: Record<string, string>): { top: string; base: string } {
  const top = newRepository();
  for (const [path, text] of Object.entries(files)) writeFileSync(join(top, path), text);
  git(top, "add", "-A");
  git(top, "commit", "-q", "--allow-empty", "-m", "base");
  return { top, base: git(top, "rev-parse", "HEAD") };
}

function run(top: string, params: unknown) {
  return runScript("diff", top, JSON.stringify(params), GIT_ENV);
}

// The diff of a.txt from "one" to "two", as git writes it with no setting of the user's.
const ONE_TO_TWO =
  "diff --git a/a.txt b/a.txt\nindex 5626abf..f719efd 100644\n--- a/a.txt\n+++ b/a.txt\n@@ -1 +1 @@\n-one\n+two\n";
// The sides of a file that reads "one" at the base and "two" in the working tree.
const ONE_AND_TWO = { old: "one\n", new: "two\n" };

// A repository whose a.txt reads "one" at `base` and "two" in the working tree.
function oneToTwo(): { top: string; base: string } {
  const made = newBase({ "a.txt": "one\n" });
  writeFileSync(join(made.top, "a.txt"), "two\n");
  return made;
}

// A repository whose docs/a.txt reads "one" at `base` and "two" in the working tree.
function inDocs(): { top: string; base: string } {
  const top = newRepository();
  mkdirSync(join(top, "docs"));
  writeFileSync(join(top, "docs", "a.txt"), "one\n");
  git(top, "add", "-A");
  git(top, "commit", "-q", "-m", "base");
  const base = git(top, "rev-parse", "HEAD");
  writeFileSync(join(top, "docs", "a.txt"), "two\n");
  return { top, base };
}

test("Given a file changed in a commit since the base and again in the working tree, when diff runs, then it writes the unified diff from the base to the working tree, with the file's text on each side", () => {
  const { top, base } = newBase({ "a.txt": "one\ntwo\nthree\n" });
  writeFileSync(join(top, "a.txt"), "one\n2\nthree\n");
  git(top, "commit", "-q", "-am", "fix");
  writeFileSync(join(top, "a.txt"), "one\n2\nthree\nfour\n");
  expect(run(top, { base, path: "a.txt" })).toEqual({
    exitCode: 0,
    stdout: `${JSON.stringify({
      diff: "diff --git a/a.txt b/a.txt\nindex 4cb29ea..ea14db2 100644\n--- a/a.txt\n+++ b/a.txt\n@@ -1,3 +1,4 @@\n one\n-two\n+2\n three\n+four\n",
      sides: { old: "one\ntwo\nthree\n", new: "one\n2\nthree\nfour\n" },
    })}\n`,
    stderr: "",
  });
});

test("Given a file removed since the base, when diff runs, then it writes each of its lines as removed, with no sides", () => {
  const { top, base } = newBase({ "gone.txt": "one\n" });
  rmSync(join(top, "gone.txt"));
  expect(run(top, { base, path: "gone.txt" })).toEqual({
    exitCode: 0,
    stdout: `${JSON.stringify({
      diff: "diff --git a/gone.txt b/gone.txt\ndeleted file mode 100644\nindex 5626abf..0000000\n--- a/gone.txt\n+++ /dev/null\n@@ -1 +0,0 @@\n-one\n",
      sides: null,
    })}\n`,
    stderr: "",
  });
});

test("Given a file that git doesn't hold yet, when diff runs, then it writes each of its lines as added, with no sides", () => {
  const { top, base } = newBase({});
  writeFileSync(join(top, "new.txt"), "one\n");
  expect(run(top, { base, path: "new.txt" })).toEqual({
    exitCode: 0,
    stdout: `${JSON.stringify({
      diff: "diff --git a/new.txt b/new.txt\nnew file mode 100644\nindex 0000000..5626abf\n--- /dev/null\n+++ b/new.txt\n@@ -0,0 +1 @@\n+one\n",
      sides: null,
    })}\n`,
    stderr: "",
  });
});

test("Given a changed file in a folder and the session in another folder of the repository, when diff runs on its path from the top, then it writes its diff", () => {
  const { top, base } = inDocs();
  mkdirSync(join(top, "elsewhere"));
  expect(run(join(top, "elsewhere"), { base, path: "docs/a.txt" })).toEqual({
    exitCode: 0,
    stdout: `${JSON.stringify({ diff: ONE_TO_TWO.replaceAll("a.txt", "docs/a.txt"), sides: ONE_AND_TWO })}\n`,
    stderr: "",
  });
});

test("Given a changed file whose path holds a space, a quote, and a letter past ASCII, which git would quote, when diff runs, then it writes the path as it is in each line of the diff's header", () => {
  const path = 'my "file" é.txt';
  const { top, base } = newBase({ [path]: "one\n" });
  writeFileSync(join(top, path), "two\n");
  expect(run(top, { base, path })).toEqual({
    exitCode: 0,
    stdout: `${JSON.stringify({ diff: ONE_TO_TWO.replaceAll("a.txt", path), sides: ONE_AND_TWO })}\n`,
    stderr: "",
  });
});

test("Given a file the same at the base and in the working tree, when diff runs, then it writes an empty diff, with no sides", () => {
  const { top, base } = newBase({ "a.txt": "one\n" });
  expect(run(top, { base, path: "a.txt" })).toEqual({
    exitCode: 0,
    stdout: '{"diff":"","sides":null}\n',
    stderr: "",
  });
});

test("Given a path with a character that a pathspec takes as a wildcard, when diff runs, then it writes the diff of that file alone", () => {
  const { top, base } = newBase({ "a*.txt": "one\n", "ab.txt": "one\n" });
  writeFileSync(join(top, "a*.txt"), "two\n");
  writeFileSync(join(top, "ab.txt"), "two\n");
  expect(run(top, { base, path: "a*.txt" })).toEqual({
    exitCode: 0,
    stdout: `${JSON.stringify({ diff: ONE_TO_TWO.replaceAll("a.txt", "a*.txt"), sides: ONE_AND_TWO })}\n`,
    stderr: "",
  });
});

test.each([
  ["color its output always", "color.ui", "always"],
  ["write no a/ and b/ before the paths", "diff.noprefix", "true"],
  ["show diffs by an external program", "diff.external", "echo external"],
])(
  "Given git set to %s, when diff runs, then it writes git's own unified diff and sides, with no color and with a/ and b/ before the paths",
  (_setting, name, value) => {
    const { top, base } = oneToTwo();
    git(top, "config", name, value);
    expect(run(top, { base, path: "a.txt" })).toEqual({
      exitCode: 0,
      stdout: `${JSON.stringify({ diff: ONE_TO_TWO, sides: ONE_AND_TWO })}\n`,
      stderr: "",
    });
  },
);

// What git writes of a file big.txt added since the base before its one line: its six lines of
// header, of 117 bytes, then the + that marks the line added. The line's end follows the line.
const ADDED_HEADER_BYTES = 118;
const ADDED_END_BYTES = 1;

// A repository with big.txt added since the base, its diff holding `bytes`, with its added line.
function withAddedDiffOf(bytes: number): { top: string; base: string; line: string } {
  const made = newBase({});
  const line = "a".repeat(bytes - ADDED_HEADER_BYTES - ADDED_END_BYTES);
  writeFileSync(join(made.top, "big.txt"), `${line}\n`);
  git(made.top, "add", "big.txt");
  return { ...made, line };
}

test("Given a diff of 1 MiB, when diff runs, then it writes the diff", () => {
  const { top, base, line } = withAddedDiffOf(1024 * 1024);
  const blob = git(top, "rev-parse", "--short", ":big.txt");
  const diff = `diff --git a/big.txt b/big.txt\nnew file mode 100644\nindex 0000000..${blob}\n--- /dev/null\n+++ b/big.txt\n@@ -0,0 +1 @@\n+${line}\n`;
  expect([Buffer.byteLength(diff), run(top, { base, path: "big.txt" })]).toEqual([
    1024 * 1024,
    { exitCode: 0, stdout: `${JSON.stringify({ diff, sides: null })}\n`, stderr: "" },
  ]);
});

test("Given a diff of 1 MiB and a byte, when diff runs, then it exits with 1, naming its size and the most", () => {
  const { top, base } = withAddedDiffOf(1024 * 1024 + 1);
  expect(run(top, { base, path: "big.txt" })).toEqual({
    exitCode: 1,
    stdout: "",
    stderr:
      "spot: diff: the diff of big.txt holds 1048577 bytes; spot shows diffs of at most 1048576\n",
  });
});

test("Given a changed file whose last line has no line's end at the base, when diff runs, then it writes each side's text as it is, the old with no line's end after its last line", () => {
  const { top, base } = newBase({ "a.txt": "one\ntwo" });
  writeFileSync(join(top, "a.txt"), "one\ntwo\n");
  expect(run(top, { base, path: "a.txt" })).toEqual({
    exitCode: 0,
    stdout: `${JSON.stringify({
      diff: "diff --git a/a.txt b/a.txt\nindex 9ed40b4..814f4a4 100644\n--- a/a.txt\n+++ b/a.txt\n@@ -1,2 +1,2 @@\n one\n-two\n\\ No newline at end of file\n+two\n",
      sides: { old: "one\ntwo", new: "one\ntwo\n" },
    })}\n`,
    stderr: "",
  });
});

test("Given a changed file whose last line, the same on both sides, has no line's end, when diff runs, then it writes each side with no line's end after its last line", () => {
  const { top, base } = newBase({ "a.txt": "one\nend" });
  writeFileSync(join(top, "a.txt"), "two\nend");
  expect(run(top, { base, path: "a.txt" })).toEqual({
    exitCode: 0,
    stdout: `${JSON.stringify({
      diff: "diff --git a/a.txt b/a.txt\nindex a94ae13..74395bb 100644\n--- a/a.txt\n+++ b/a.txt\n@@ -1,2 +1,2 @@\n-one\n+two\n end\n\\ No newline at end of file\n",
      sides: { old: "one\nend", new: "two\nend" },
    })}\n`,
    stderr: "",
  });
});

test("Given a changed file whose unchanged lines lie farther from its change than the diff shows, when diff runs, then it writes the sides whole, each unchanged line among them", () => {
  const lines = (middle: string) => `1\n2\n3\n4\n${middle}\n6\n7\n8\n9\n10\n`;
  const { top, base } = newBase({ "a.txt": lines("5") });
  writeFileSync(join(top, "a.txt"), lines("five"));
  expect(run(top, { base, path: "a.txt" })).toEqual({
    exitCode: 0,
    stdout: `${JSON.stringify({
      diff: "diff --git a/a.txt b/a.txt\nindex f00c965..33011fd 100644\n--- a/a.txt\n+++ b/a.txt\n@@ -2,7 +2,7 @@\n 2\n 3\n 4\n-5\n+five\n 6\n 7\n 8\n",
      sides: { old: lines("5"), new: lines("five") },
    })}\n`,
    stderr: "",
  });
});

test("Given a file whose mode alone changed since the base, when diff runs, then it writes the diff of its mode, with no sides", () => {
  const { top, base } = newBase({ "a.sh": "one\n" });
  chmodSync(join(top, "a.sh"), 0o755);
  expect(run(top, { base, path: "a.sh" })).toEqual({
    exitCode: 0,
    stdout: `${JSON.stringify({
      diff: "diff --git a/a.sh b/a.sh\nold mode 100644\nnew mode 100755\n",
      sides: null,
    })}\n`,
    stderr: "",
  });
});

// A repository whose big.txt holds a long line, then "one" at the base and `last` in the working
// tree, its two sides holding `bytes` together.
function withSidesOf(bytes: number, last: string): { top: string; base: string; long: string } {
  const long = "a".repeat((bytes - "one\n".length - `${last}\n`.length) / 2 - 1);
  const made = newBase({ "big.txt": `${long}\none\n` });
  writeFileSync(join(made.top, "big.txt"), `${long}\n${last}\n`);
  git(made.top, "add", "big.txt");
  return { ...made, long };
}

// The diff of big.txt of withSidesOf(), its line "one" turned to `last`.
function bigDiffOf(top: string, long: string, last: string): string {
  const [from, to] = [
    git(top, "rev-parse", "--short", "HEAD:big.txt"),
    git(top, "rev-parse", "--short", ":big.txt"),
  ];
  return `diff --git a/big.txt b/big.txt\nindex ${from}..${to} 100644\n--- a/big.txt\n+++ b/big.txt\n@@ -1,2 +1,2 @@\n ${long}\n-one\n+${last}\n`;
}

test("Given a changed file whose two sides hold 1 MiB together, when diff runs, then it writes the diff with both sides", () => {
  const { top, base, long } = withSidesOf(1024 * 1024, "two");
  const sides = { old: `${long}\none\n`, new: `${long}\ntwo\n` };
  expect([
    Buffer.byteLength(sides.old) + Buffer.byteLength(sides.new),
    run(top, { base, path: "big.txt" }),
  ]).toEqual([
    1024 * 1024,
    {
      exitCode: 0,
      stdout: `${JSON.stringify({ diff: bigDiffOf(top, long, "two"), sides })}\n`,
      stderr: "",
    },
  ]);
});

test("Given a changed file whose two sides hold 1 MiB and a byte together, when diff runs, then it writes the diff with no sides", () => {
  const { top, base, long } = withSidesOf(1024 * 1024 + 1, "four");
  expect([
    `${long}\none\n`.length + `${long}\nfour\n`.length,
    run(top, { base, path: "big.txt" }),
  ]).toEqual([
    1024 * 1024 + 1,
    {
      exitCode: 0,
      stdout: `${JSON.stringify({ diff: bigDiffOf(top, long, "four"), sides: null })}\n`,
      stderr: "",
    },
  ]);
});

test("Given a binary file changed since the base, when diff runs, then it exits with 1, naming a binary file", () => {
  const { top, base } = newBase({ "a.bin": "one\0" });
  writeFileSync(join(top, "a.bin"), "two\0");
  expect(run(top, { base, path: "a.bin" })).toEqual({
    exitCode: 1,
    stdout: "",
    stderr: "spot: diff: a.bin is a binary file; spot shows the diffs of text files only\n",
  });
});

test("Given parameters that aren't JSON, when diff runs, then it exits with 1, saying they must be JSON", () => {
  const { top } = newBase({});
  expect(runScript("diff", top, "{", GIT_ENV)).toEqual({
    exitCode: 1,
    stdout: "",
    stderr: "spot: diff: the parameters must be JSON\n",
  });
});

test("Given a base that is no commit's full hash, when diff runs, then it exits with 1, naming what base takes", () => {
  const { top } = newBase({ "a.txt": "one\n" });
  expect(run(top, { base: "--output=x", path: "a.txt" })).toEqual({
    exitCode: 1,
    stdout: "",
    stderr:
      'spot: diff: "base" must be the full hash of the commit that pr gives, not "--output=x"\n',
  });
});

test("Given parameters that are no object, when diff runs, then it exits with 1, naming what base takes", () => {
  const { top } = newBase({});
  expect(runScript("diff", top, "null", GIT_ENV)).toEqual({
    exitCode: 1,
    stdout: "",
    stderr: 'spot: diff: "base" must be the full hash of the commit that pr gives, not undefined\n',
  });
});

test("Given a path that is no text, when diff runs, then it exits with 1, naming what path takes", () => {
  const { top, base } = newBase({ "a.txt": "one\n" });
  expect(run(top, { base, path: 1 })).toEqual({
    exitCode: 1,
    stdout: "",
    stderr:
      'spot: diff: "path" must be the path of a file from the repository\'s top, such as "README.md", not 1\n',
  });
});

test("Given a base that names no commit of the repository, when diff runs, then it exits with 1, giving git's words", () => {
  const { top } = newBase({ "a.txt": "one\n" });
  const base = "0".repeat(40);
  expect(run(top, { base, path: "a.txt" })).toEqual({
    exitCode: 1,
    stdout: "",
    stderr: `spot: diff: git can't give the diff of a.txt since ${base}: fatal: bad object ${base}\n`,
  });
});

test("Given the path of a folder that holds a changed file, when diff runs, then it exits with 1, naming a folder", () => {
  const { top, base } = inDocs();
  expect(run(top, { base, path: "docs" })).toEqual({
    exitCode: 1,
    stdout: "",
    stderr:
      'spot: diff: docs is a folder; "path" must be the path of a file from the repository\'s top, as pr gives it\n',
  });
});

test("Given the path of a folder that holds no change, when diff runs, then it writes an empty diff, with no sides", () => {
  const { top } = inDocs();
  git(top, "commit", "-q", "-am", "fix");
  const later = git(top, "rev-parse", "HEAD");
  expect(run(top, { base: later, path: "docs" })).toEqual({
    exitCode: 0,
    stdout: '{"diff":"","sides":null}\n',
    stderr: "",
  });
});

test("Given a path outside the repository, when diff runs, then it exits with 1, giving git's words", () => {
  const { top, base } = newBase({ "a.txt": "one\n" });
  expect(run(top, { base, path: "../a.txt" })).toEqual({
    exitCode: 1,
    stdout: "",
    stderr: `spot: diff: git can't give the diff of ../a.txt since ${base}: fatal: ../a.txt: '../a.txt' is outside repository at '${top}'\n`,
  });
});
