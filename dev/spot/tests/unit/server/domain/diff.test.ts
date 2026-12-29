import { expect, test } from "bun:test";
import { chmodSync, mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Diffs, diffsOf } from "../../../../../../plugins/spot/server/domain/diff";
import type { GitHub } from "../../../../../../plugins/spot/server/infra/github";
import { githubIn } from "../../../../../../plugins/spot/server/infra/github";
import { gitIn } from "../../../../../../plugins/spot/server/infra/git";
import { committedRepository, git, newClone, newRepository } from "../../folders";
import { answerOf } from "../answerOf";
import { useEnv, useOwnGit } from "../env";
import { type Gh, ghAnswering } from "../gh";

useOwnGit();

const DOCS = { "kept.md": "one\n", "gone.md": "one\n", "old.md": "one\n" };

function newBase(files: Record<string, string>): { top: string; base: string } {
  const top = committedRepository(files);
  return { top, base: git(top, "rev-parse", "HEAD") };
}

function diffs(top: string): Diffs {
  return diffsOf(gitIn(top), { pullRequest: () => Promise.reject(new Error("no gh in a diff")) });
}

function run(top: string, params: { base: string; path: string }) {
  return answerOf(diffs(top).diff(params.base, params.path));
}

const ONE_TO_TWO =
  "diff --git a/a.txt b/a.txt\nindex 5626abf..f719efd 100644\n--- a/a.txt\n+++ b/a.txt\n@@ -1 +1 @@\n-one\n+two\n";
const ONE_AND_TWO = { old: "one\n", new: "two\n" };

function oneToTwo(): { top: string; base: string } {
  const made = newBase({ "a.txt": "one\n" });
  writeFileSync(join(made.top, "a.txt"), "two\n");
  return made;
}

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

test("Given a file changed in a commit since the base and again in the working tree, when its diff is asked, then it gives the unified diff from the base to the working tree, with the file's text on each side", async () => {
  const { top, base } = newBase({ "a.txt": "one\ntwo\nthree\n" });
  writeFileSync(join(top, "a.txt"), "one\n2\nthree\n");
  git(top, "commit", "-q", "-am", "fix");
  writeFileSync(join(top, "a.txt"), "one\n2\nthree\nfour\n");
  expect(await run(top, { base, path: "a.txt" })).toEqual({
    diff: "diff --git a/a.txt b/a.txt\nindex 4cb29ea..ea14db2 100644\n--- a/a.txt\n+++ b/a.txt\n@@ -1,3 +1,4 @@\n one\n-two\n+2\n three\n+four\n",
    sides: { old: "one\ntwo\nthree\n", new: "one\n2\nthree\nfour\n" },
  });
});

test("Given a file removed since the base, when its diff is asked, then it gives each of its lines as removed, with no sides", async () => {
  const { top, base } = newBase({ "gone.txt": "one\n" });
  rmSync(join(top, "gone.txt"));
  expect(await run(top, { base, path: "gone.txt" })).toEqual({
    diff: "diff --git a/gone.txt b/gone.txt\ndeleted file mode 100644\nindex 5626abf..0000000\n--- a/gone.txt\n+++ /dev/null\n@@ -1 +0,0 @@\n-one\n",
    sides: null,
  });
});

test("Given a file that git doesn't hold yet, when its diff is asked, then it gives each of its lines as added, with no sides", async () => {
  const { top, base } = newBase({});
  writeFileSync(join(top, "new.txt"), "one\n");
  expect(await run(top, { base, path: "new.txt" })).toEqual({
    diff: "diff --git a/new.txt b/new.txt\nnew file mode 100644\nindex 0000000..5626abf\n--- /dev/null\n+++ b/new.txt\n@@ -0,0 +1 @@\n+one\n",
    sides: null,
  });
});

test("Given a changed file in a folder and the session in another folder of the repository, when its diff is asked on its path from the top, then it gives its diff", async () => {
  const { top, base } = inDocs();
  mkdirSync(join(top, "elsewhere"));
  expect(await run(join(top, "elsewhere"), { base, path: "docs/a.txt" })).toEqual({
    diff: ONE_TO_TWO.replaceAll("a.txt", "docs/a.txt"),
    sides: ONE_AND_TWO,
  });
});

test("Given a changed file whose path holds a space, a quote, and a letter past ASCII, which git would quote, when its diff is asked, then it gives the path as it is in each line of the diff's header", async () => {
  const path = 'my "file" é.txt';
  const { top, base } = newBase({ [path]: "one\n" });
  writeFileSync(join(top, path), "two\n");
  expect(await run(top, { base, path })).toEqual({
    diff: ONE_TO_TWO.replaceAll("a.txt", path),
    sides: ONE_AND_TWO,
  });
});

test("Given a file the same at the base and in the working tree, when its diff is asked, then it gives an empty diff, with no sides", async () => {
  const { top, base } = newBase({ "a.txt": "one\n" });
  expect(await run(top, { base, path: "a.txt" })).toEqual({ diff: "", sides: null });
});

test("Given a path with a character that a pathspec takes as a wildcard, when its diff is asked, then it gives the diff of that file alone", async () => {
  const { top, base } = newBase({ "a*.txt": "one\n", "ab.txt": "one\n" });
  writeFileSync(join(top, "a*.txt"), "two\n");
  writeFileSync(join(top, "ab.txt"), "two\n");
  expect(await run(top, { base, path: "a*.txt" })).toEqual({
    diff: ONE_TO_TWO.replaceAll("a.txt", "a*.txt"),
    sides: ONE_AND_TWO,
  });
});

test.each([
  ["color its output always", "color.ui", "always"],
  ["write no a/ and b/ before the paths", "diff.noprefix", "true"],
  ["show diffs by an external program", "diff.external", "echo external"],
])(
  "Given git set to %s, when its diff is asked, then it gives git's own unified diff and sides, with no color and with a/ and b/ before the paths",
  async (_setting, name, value) => {
    const { top, base } = oneToTwo();
    git(top, "config", name, value);
    expect(await run(top, { base, path: "a.txt" })).toEqual({
      diff: ONE_TO_TWO,
      sides: ONE_AND_TWO,
    });
  },
);

const ADDED_HEADER_BYTES = 118;
const ADDED_END_BYTES = 1;

function withAddedDiffOf(bytes: number): { top: string; base: string; line: string } {
  const made = newBase({});
  const line = "a".repeat(bytes - ADDED_HEADER_BYTES - ADDED_END_BYTES);
  writeFileSync(join(made.top, "big.txt"), `${line}\n`);
  git(made.top, "add", "big.txt");
  return { ...made, line };
}

test("Given a diff of 1 MiB, when its diff is asked, then it gives the diff", async () => {
  const { top, base, line } = withAddedDiffOf(1024 * 1024);
  const blob = git(top, "rev-parse", "--short", ":big.txt");
  const diff = `diff --git a/big.txt b/big.txt\nnew file mode 100644\nindex 0000000..${blob}\n--- /dev/null\n+++ b/big.txt\n@@ -0,0 +1 @@\n+${line}\n`;
  expect([Buffer.byteLength(diff), await run(top, { base, path: "big.txt" })]).toEqual([
    1024 * 1024,
    { diff, sides: null },
  ]);
});

test("Given a diff of 1 MiB and a byte, when its diff is asked, then it is refused, naming its size and the most", async () => {
  const { top, base } = withAddedDiffOf(1024 * 1024 + 1);
  expect(await run(top, { base, path: "big.txt" })).toEqual({
    why: "unfit",
    message: "the diff of big.txt holds 1048577 bytes; spot shows diffs of at most 1048576",
  });
});

test("Given a changed file whose last line has no line's end at the base, when its diff is asked, then it gives each side's text as it is, the old with no line's end after its last line", async () => {
  const { top, base } = newBase({ "a.txt": "one\ntwo" });
  writeFileSync(join(top, "a.txt"), "one\ntwo\n");
  expect(await run(top, { base, path: "a.txt" })).toEqual({
    diff: "diff --git a/a.txt b/a.txt\nindex 9ed40b4..814f4a4 100644\n--- a/a.txt\n+++ b/a.txt\n@@ -1,2 +1,2 @@\n one\n-two\n\\ No newline at end of file\n+two\n",
    sides: { old: "one\ntwo", new: "one\ntwo\n" },
  });
});

test("Given a changed file whose last line, the same on both sides, has no line's end, when its diff is asked, then it gives each side with no line's end after its last line", async () => {
  const { top, base } = newBase({ "a.txt": "one\nend" });
  writeFileSync(join(top, "a.txt"), "two\nend");
  expect(await run(top, { base, path: "a.txt" })).toEqual({
    diff: "diff --git a/a.txt b/a.txt\nindex a94ae13..74395bb 100644\n--- a/a.txt\n+++ b/a.txt\n@@ -1,2 +1,2 @@\n-one\n+two\n end\n\\ No newline at end of file\n",
    sides: { old: "one\nend", new: "two\nend" },
  });
});

test("Given a changed file whose unchanged lines lie farther from its change than the diff shows, when its diff is asked, then it gives the sides whole, each unchanged line among them", async () => {
  const lines = (middle: string) => `1\n2\n3\n4\n${middle}\n6\n7\n8\n9\n10\n`;
  const { top, base } = newBase({ "a.txt": lines("5") });
  writeFileSync(join(top, "a.txt"), lines("five"));
  expect(await run(top, { base, path: "a.txt" })).toEqual({
    diff: "diff --git a/a.txt b/a.txt\nindex f00c965..33011fd 100644\n--- a/a.txt\n+++ b/a.txt\n@@ -2,7 +2,7 @@\n 2\n 3\n 4\n-5\n+five\n 6\n 7\n 8\n",
    sides: { old: lines("5"), new: lines("five") },
  });
});

test("Given a file whose mode alone changed since the base, when its diff is asked, then it gives the diff of its mode, with no sides", async () => {
  const { top, base } = newBase({ "a.sh": "one\n" });
  chmodSync(join(top, "a.sh"), 0o755);
  expect(await run(top, { base, path: "a.sh" })).toEqual({
    diff: "diff --git a/a.sh b/a.sh\nold mode 100644\nnew mode 100755\n",
    sides: null,
  });
});

function withSidesOf(bytes: number, last: string): { top: string; base: string; long: string } {
  const long = "a".repeat((bytes - "one\n".length - `${last}\n`.length) / 2 - 1);
  const made = newBase({ "big.txt": `${long}\none\n` });
  writeFileSync(join(made.top, "big.txt"), `${long}\n${last}\n`);
  git(made.top, "add", "big.txt");
  return { ...made, long };
}

function bigDiffOf(top: string, long: string, last: string): string {
  const [from, to] = [
    git(top, "rev-parse", "--short", "HEAD:big.txt"),
    git(top, "rev-parse", "--short", ":big.txt"),
  ];
  return `diff --git a/big.txt b/big.txt\nindex ${from}..${to} 100644\n--- a/big.txt\n+++ b/big.txt\n@@ -1,2 +1,2 @@\n ${long}\n-one\n+${last}\n`;
}

test("Given a changed file whose two sides hold 1 MiB together, when its diff is asked, then it gives the diff with both sides", async () => {
  const { top, base, long } = withSidesOf(1024 * 1024, "two");
  const sides = { old: `${long}\none\n`, new: `${long}\ntwo\n` };
  expect([
    Buffer.byteLength(sides.old) + Buffer.byteLength(sides.new),
    await run(top, { base, path: "big.txt" }),
  ]).toEqual([1024 * 1024, { diff: bigDiffOf(top, long, "two"), sides }]);
});

test("Given a changed file whose two sides hold 1 MiB and a byte together, when its diff is asked, then it gives the diff with no sides", async () => {
  const { top, base, long } = withSidesOf(1024 * 1024 + 1, "four");
  expect([
    `${long}\none\n`.length + `${long}\nfour\n`.length,
    await run(top, { base, path: "big.txt" }),
  ]).toEqual([1024 * 1024 + 1, { diff: bigDiffOf(top, long, "four"), sides: null }]);
});

test("Given a changed HTML file with a line of 1 MiB beside the change, as a deck with an image inside has, when its diff is asked, then it gives the diff with both sides", async () => {
  const image = "a".repeat(1024 * 1024);
  const [old, now] = [`${image}\none\n`, `${image}\ntwo\n`];
  const { top, base } = newBase({ "deck.html": old });
  writeFileSync(join(top, "deck.html"), now);
  const sides = { old, new: now };
  expect(await run(top, { base, path: "deck.html" })).toMatchObject({ sides });
});

test("Given an added HTML file of more than 1 MiB, when its diff is asked, then it gives the diff", async () => {
  const { top, base } = newBase({});
  const image = "a".repeat(1024 * 1024);
  writeFileSync(join(top, "deck.html"), `${image}\n`);
  git(top, "add", "deck.html");
  const added: unknown = expect.stringContaining(`+${image}\n`);
  expect<unknown>(await run(top, { base, path: "deck.html" })).toEqual({
    diff: added,
    sides: null,
  });
});

test("Given a binary file changed since the base, when its diff is asked, then it is refused, naming a binary file", async () => {
  const { top, base } = newBase({ "a.bin": "one\0" });
  writeFileSync(join(top, "a.bin"), "two\0");
  expect(await run(top, { base, path: "a.bin" })).toEqual({
    why: "unfit",
    message: "a.bin is a binary file; spot shows the diffs of text files only",
  });
});

test("Given a base that is no commit's full hash, when its diff is asked, then it is refused, naming what base takes, so that git never takes it for an option", async () => {
  const { top } = newBase({ "a.txt": "one\n" });
  expect(await run(top, { base: "--output=x", path: "a.txt" })).toEqual({
    why: "wrong",
    message:
      '"base" must be the full hash of the commit that the pull request\'s files give, not "--output=x"',
  });
});

test("Given a base that names no commit of the repository, when its diff is asked, then it is refused, giving git's words", async () => {
  const { top } = newBase({ "a.txt": "one\n" });
  const base = "0".repeat(40);
  expect(await run(top, { base, path: "a.txt" })).toEqual({
    why: "failed",
    message: `git can't give the diff of a.txt since ${base}: fatal: bad object ${base}`,
  });
});

test("Given the path of a folder that holds a changed file, when its diff is asked, then it is refused, naming a folder", async () => {
  const { top, base } = inDocs();
  expect(await run(top, { base, path: "docs" })).toEqual({
    why: "unfit",
    message:
      "docs is a folder; \"path\" must be the path of a file from the repository's top, as the pull request's files give it",
  });
});

test("Given the path of a folder that holds no change, when its diff is asked, then it gives an empty diff, with no sides", async () => {
  const { top } = inDocs();
  git(top, "commit", "-q", "-am", "fix");
  const later = git(top, "rev-parse", "HEAD");
  expect(await run(top, { base: later, path: "docs" })).toEqual({ diff: "", sides: null });
});

test("Given a path outside the repository, when its diff is asked, then it is refused, giving git's words", async () => {
  const { top, base } = newBase({ "a.txt": "one\n" });
  expect(await run(top, { base, path: "../a.txt" })).toEqual({
    why: "failed",
    message: `git can't give the diff of ../a.txt since ${base}: fatal: ../a.txt: '../a.txt' is outside repository at '${top}'`,
  });
});

function diffsWith(top: string, gh: Gh): Diffs {
  useEnv({ PATH: gh.PATH });
  return diffsOf(gitIn(top), githubIn(top));
}

function files(top: string, gh = ghAnswering("an open pull request")) {
  return answerOf(diffsWith(top, gh).pullRequest());
}

test("Given a branch that changes a file in a commit, adds one, removes one, and changes one in the working tree alone, when the pull request's files are asked, then it gives where the branch left main and each of those files, in order", async () => {
  const { top, base } = newClone(DOCS);
  writeFileSync(join(top, "kept.md"), "two\n");
  writeFileSync(join(top, "new.md"), "one\n");
  rmSync(join(top, "gone.md"));
  git(top, "add", "-A");
  git(top, "commit", "-q", "-m", "feature");
  writeFileSync(join(top, "old.md"), "two\n");
  expect(await files(top)).toEqual({ base, paths: ["gone.md", "kept.md", "new.md", "old.md"] });
});

test("Given a file that git doesn't hold yet and one that .gitignore leaves out, when the files are asked, then it gives the one git doesn't hold yet alone", async () => {
  const { top, base } = newClone(DOCS);
  writeFileSync(join(top, ".gitignore"), "ignored.md\n");
  writeFileSync(join(top, "ignored.md"), "one\n");
  writeFileSync(join(top, "untracked.md"), "one\n");
  expect(await files(top)).toEqual({ base, paths: [".gitignore", "untracked.md"] });
});

test("Given a file taken out of git's index but kept in the working tree, when the files are asked, then it gives the file once", async () => {
  const { top, base } = newClone(DOCS);
  git(top, "rm", "-q", "--cached", "kept.md");
  expect(await files(top)).toEqual({ base, paths: ["kept.md"] });
});

test("Given a changed file in a folder and the session in another folder of the repository, when the files are asked, then it gives the file by its path from the top", async () => {
  const { top, base } = newClone(DOCS);
  mkdirSync(join(top, "docs"));
  mkdirSync(join(top, "elsewhere"));
  writeFileSync(join(top, "docs", "guide.md"), "one\n");
  writeFileSync(join(top, "elsewhere", "other.md"), "one\n");
  git(top, "add", "-A");
  git(top, "commit", "-q", "-m", "docs");
  expect(await files(join(top, "elsewhere"))).toEqual({
    base,
    paths: ["docs/guide.md", "elsewhere/other.md"],
  });
});

test("Given a changed file whose path git would quote, when the files are asked, then it gives the path as it is", async () => {
  const { top, base } = newClone(DOCS);
  writeFileSync(join(top, 'my "file" é.md'), "one\n");
  git(top, "add", "-A");
  git(top, "commit", "-q", "-m", "unusual");
  expect(await files(top)).toEqual({ base, paths: ['my "file" é.md'] });
});

test("Given main moved on past where the branch left it, when the files are asked, then it gives where the branch left main, and none of the files that main changed since, as GitHub's Files changed starts at the merge base", async () => {
  const { top, origin, base } = newClone(DOCS);
  writeFileSync(join(origin, "kept.md"), "main's\n");
  git(origin, "commit", "-q", "-am", "main moves on");
  git(top, "fetch", "-q");
  writeFileSync(join(top, "old.md"), "two\n");
  expect(await files(top)).toEqual({ base, paths: ["old.md"] });
});

test("Given a file renamed on the branch, when the files are asked, then it gives its old path and its new path", async () => {
  const { top, base } = newClone(DOCS);
  renameSync(join(top, "old.md"), join(top, "renamed.md"));
  git(top, "add", "-A");
  git(top, "commit", "-q", "-m", "rename");
  expect(await files(top)).toEqual({ base, paths: ["old.md", "renamed.md"] });
});

test("Given a branch that changes nothing yet, when the files are asked, then it gives where the branch left main and no file", async () => {
  const { top, base } = newClone(DOCS);
  expect(await files(top)).toEqual({ base, paths: [] });
});

test("Given a branch that no pull request comes from, when the files are asked, then it is refused as failed with gh's words", async () => {
  const { top } = newClone(DOCS);
  expect(await files(top, ghAnswering("a branch with no pull request"))).toEqual({
    why: "failed",
    message: `gh can't name the pull request's base branch: no pull requests found for branch "no-pr-here"`,
  });
});

const LEFT_NOWHERE =
  "git finds no commit where HEAD left main@{upstream}, the remote branch that the pull request's base branch main follows";

test.each([
  [
    "follows no remote branch",
    ["branch", "--unset-upstream", "main"],
    `${LEFT_NOWHERE}: fatal: no upstream configured for branch 'main'`,
  ],
  [
    "has no local branch of its name",
    ["branch", "-q", "-D", "main"],
    `${LEFT_NOWHERE}: fatal: no such branch: 'main'`,
  ],
])(
  "Given a base branch that %s, when the files are asked, then it is refused as failed, naming the branch and giving git's words",
  async (_what, args, message) => {
    const { top } = newClone(DOCS);
    git(top, ...args);
    expect(await files(top)).toEqual({ why: "failed", message });
  },
);

test("Given a base branch with no commit in common with the branch, when the files are asked, then it is refused as failed, naming the branch", async () => {
  const { top } = newClone(DOCS);
  git(top, "checkout", "-q", "--orphan", "alone");
  writeFileSync(join(top, "alone.md"), "one\n");
  git(top, "add", "alone.md");
  git(top, "commit", "-q", "-m", "alone");
  expect(await files(top)).toEqual({ why: "failed", message: LEFT_NOWHERE });
});

function heldGitHub() {
  const asks: { resolve: (base: string) => void; reject: (error: Error) => void }[] = [];
  const github: GitHub = {
    pullRequest: () =>
      new Promise((resolve, reject) => {
        asks.push({
          resolve: (base) =>
            resolve({ base, number: 1, url: "https://github.com/a/b/pull/1", state: "open" }),
          reject,
        });
      }),
  };
  return { github, asks };
}

const PULL_REQUEST = {
  number: 329,
  url: "https://github.com/lovaizu/ccpm/pull/329",
  state: "open" as const,
};

test("Given a branch with a pull request, when its files and the header are asked at once, then again, then gh ran once", async () => {
  const { top, base } = newClone(DOCS);
  const gh = ghAnswering("an open pull request");
  const diffs = diffsWith(top, gh);
  const first = await Promise.all([diffs.pullRequest(), diffs.header()]);
  const again = await Promise.all([diffs.pullRequest(), diffs.header()]);
  const header = { branch: "feature", pullRequest: PULL_REQUEST };
  expect([first, again, gh.runs()]).toEqual([
    [{ base, paths: [] }, header],
    [{ base, paths: [] }, header],
    1,
  ]);
});

function heldDiffs(top: string) {
  const { github, asks } = heldGitHub();
  return { diffs: diffsOf(gitIn(top), github), asks };
}

async function settled(asks: unknown[], count: number): Promise<void> {
  while (asks.length < count) await Bun.sleep(1);
}

test("Given gh that fails, then answers, when the files are asked twice, then the first is refused as failed and the second gives them", async () => {
  const { top, base } = newClone(DOCS);
  const { diffs, asks } = heldDiffs(top);
  const first = answerOf(diffs.pullRequest());
  await settled(asks, 1);
  asks[0]?.reject(Object.assign(new Error("gh is down"), { code: "EGH" }));
  const refused = await first;
  const second = diffs.pullRequest();
  await settled(asks, 2);
  asks[1]?.resolve("main");
  expect([refused, await second]).toEqual([
    { why: "failed", message: "gh is down" },
    { base, paths: [] },
  ]);
});

test("Given gh still running, when the pull request is forgotten, gh answers, and the files are asked again, then gh runs again", async () => {
  const { top } = newClone(DOCS);
  const { diffs, asks } = heldDiffs(top);
  const first = diffs.pullRequest();
  await settled(asks, 1);
  diffs.forgetPullRequest();
  asks[0]?.resolve("main");
  await first;
  const second = diffs.pullRequest();
  await settled(asks, 2);
  asks[1]?.resolve("main");
  await second;
  expect(asks.length).toBe(2);
});

test("Given gh that fails after the pull request was forgotten and asked anew, when the files are asked again, then the newer answer still holds", async () => {
  const { top } = newClone(DOCS);
  const { diffs, asks } = heldDiffs(top);
  const first = answerOf(diffs.pullRequest());
  await settled(asks, 1);
  diffs.forgetPullRequest();
  const second = diffs.pullRequest();
  await settled(asks, 2);
  asks[0]?.reject(Object.assign(new Error("gh is down"), { code: "EGH" }));
  await first;
  asks[1]?.resolve("main");
  await second;
  await diffs.pullRequest();
  expect(asks.length).toBe(2);
});

test("Given another branch checked out, when the files are asked, then gh runs for that branch", async () => {
  const { top } = newClone(DOCS);
  const gh = ghAnswering("an open pull request");
  const diffs = diffsWith(top, gh);
  await diffs.pullRequest();
  git(top, "checkout", "-q", "-b", "other");
  await diffs.pullRequest();
  expect(gh.runs()).toBe(2);
});

test("Given a branch with no pull request, when the header is asked, then it gives the branch alone", async () => {
  const { top } = newClone(DOCS);
  const diffs = diffsWith(top, ghAnswering("a branch with no pull request"));
  expect(await diffs.header()).toEqual({ branch: "feature" });
});

test("Given a detached HEAD, when the header is asked, then it gives neither and gh doesn't run", async () => {
  const { top } = newClone(DOCS);
  git(top, "checkout", "-q", "--detach");
  const gh = ghAnswering("an open pull request");
  expect([await diffsWith(top, gh).header(), gh.runs()]).toEqual([{}, 0]);
});

test("Given a GitHub that fails for another reason than its own, when the header or the files are asked, then the error passes", async () => {
  const { top } = newClone(DOCS);
  const diffs = diffsOf(gitIn(top), { pullRequest: () => Promise.reject(new RangeError("bug")) });
  const header = await diffs.header().catch((error: unknown) => error);
  const given = await diffs.pullRequest().catch((error: unknown) => error);
  expect([header, given]).toEqual([new RangeError("bug"), new RangeError("bug")]);
});

test("Given a detached HEAD, when the pull request's files are asked, then gh is asked for them", async () => {
  const { top, base } = newClone(DOCS);
  git(top, "checkout", "-q", "--detach");
  expect(await files(top)).toEqual({ base, paths: [] });
});
