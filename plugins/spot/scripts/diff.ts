// The diff of one file of the branch's pull request, which the page shows in PR mode. The command
// table runs it as `bun scripts/diff.ts` in the session's working folder, with the command's
// parameters as JSON on its standard input, and takes what it writes to its standard output, as
// JSON, as the result.
//
// It takes `{ "base": <the commit's full hash that scripts/pr.ts gives>, "path": <a file's path
// from the repository's top, as scripts/pr.ts gives it> }` and writes `{ "diff": <text> }`: the
// file's unified diff from `base` to the working tree, as git writes it with none of the user's
// settings of its look, a file that git doesn't hold yet as added whole, or "" where the file is the
// same in both, whatever folder of the repository the session is in. The header's lines name the
// file by `path` as it is, after a/ on the old side and b/ on the new, with none of git's quoting
// and nothing after it. It refuses, writing why to its standard error and exiting with 1, a base or
// a path that git can't diff, the path of a folder that holds a change, and the diff of a binary
// file or of more than 1 MiB. The path of a folder that holds no change gives "", as the page
// passes only the paths that pr gives.
import { rootOf } from "../server/root";

// A larger diff would make the page slow to draw, and the mod reads at most 4 MiB of what a script
// writes, which a diff as JSON may pass.
const MOST_BYTES = 1024 * 1024;
// A commit's full hash, in SHA-1 or SHA-256, as scripts/pr.ts gives it, which git can't take for an
// option either.
const FULL_HASH = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
// The line by which git tells a binary file in place of its lines, which start with a space, + or -.
const BINARY = /^Binary files .* differ$/m;

class Refusal extends Error {}

function paramsOf(text: string): { base: string; path: string } {
  let params: unknown;
  try {
    params = JSON.parse(text);
  } catch {
    throw new Refusal("the parameters must be JSON");
  }
  const { base, path } = (params ?? {}) as { base?: unknown; path?: unknown };
  if (typeof base !== "string" || !FULL_HASH.test(base)) {
    throw new Refusal(
      `"base" must be the full hash of the commit that pr gives, not ${JSON.stringify(base)}`,
    );
  }
  if (typeof path !== "string" || path === "") {
    throw new Refusal(
      `"path" must be the path of a file from the repository's top, such as "README.md", not ${JSON.stringify(path)}`,
    );
  }
  return { base, path };
}

// What git writes, run in the repository with `args`, where it exits with 0, or 1 for a diff that
// finds a change. Refuses, with git's words, where git fails.
function git(args: string[], { base, path }: { base: string; path: string }): Buffer {
  const ran = Bun.spawnSync(["git", ...args], { cwd: rootOf() });
  if (ran.exitCode > 1) {
    throw new Refusal(
      `git can't give the diff of ${path} since ${base}: ${ran.stderr.toString().trim()}`,
    );
  }
  return ran.stdout;
}

// The files that `path` names, which a folder's path names each of: the ones changed since `base`,
// and the ones git doesn't hold yet, by the git commands that list the pull request's files in
// scripts/pr.ts, so that a change to them changes both. --literal-pathspecs takes the path as it
// is, where a pathspec would take * for any text, and -z keeps each path as it is, where git would
// quote it.
function filesOf(params: { base: string; path: string }): { changed: string[]; added: string[] } {
  const listed = (args: string[]) =>
    git(["--literal-pathspecs", ...args, "--", params.path], params)
      .toString()
      .split("\0")
      .filter((path) => path !== "");
  return {
    changed: listed(["diff", "--name-only", "-z", "--no-renames", params.base]),
    added: listed(["ls-files", "-z", "--others", "--exclude-standard"]),
  };
}

// `diff` with each line of its header naming the file by `path`, where git quotes a path with an
// unusual character and puts a tab after one with a space. The header runs to the first hunk, and
// /dev/null stands for the side where the file isn't.
function withPath(diff: string, path: string): string {
  const lines = diff.split("\n");
  const hunk = lines.findIndex((line) => line.startsWith("@@ "));
  return lines
    .map((line, at) => {
      if (hunk !== -1 && at >= hunk) return line;
      if (line.startsWith("diff --git ")) return `diff --git a/${path} b/${path}`;
      if (line.startsWith("--- ") && line !== "--- /dev/null") return `--- a/${path}`;
      if (line.startsWith("+++ ") && line !== "+++ /dev/null") return `+++ b/${path}`;
      return line;
    })
    .join("\n");
}

function diffOf(params: { base: string; path: string }): string {
  const { base, path } = params;
  const { changed, added } = filesOf(params);
  if ([...changed, ...added].some((file) => file !== path)) {
    throw new Refusal(
      `${path} is a folder; "path" must be the path of a file from the repository's top, as pr gives it`,
    );
  }
  // --no-color, --no-ext-diff and the prefixes undo the user's settings that would change what the
  // page reads. git diff leaves out a file that git doesn't hold yet, which --no-index diffs from
  // nothing.
  const look = ["--no-color", "--no-ext-diff", "--src-prefix=a/", "--dst-prefix=b/"];
  const stdout =
    added.length === 0
      ? git(["--literal-pathspecs", "diff", ...look, base, "--", path], params)
      : git(["diff", "--no-index", ...look, "--", "/dev/null", path], params);
  const bytes = stdout.byteLength;
  if (bytes > MOST_BYTES) {
    throw new Refusal(
      `the diff of ${path} holds ${bytes} bytes; spot shows diffs of at most ${MOST_BYTES}`,
    );
  }
  const diff = stdout.toString();
  if (BINARY.test(diff)) {
    throw new Refusal(`${path} is a binary file; spot shows the diffs of text files only`);
  }
  return withPath(diff, path);
}

try {
  console.log(JSON.stringify({ diff: diffOf(paramsOf(await Bun.stdin.text())) }));
} catch (error) {
  /* istanbul ignore if -- the checks and git refuse by Refusal alone */
  if (!(error instanceof Refusal)) throw error;
  console.error(`spot: diff: ${error.message}`);
  process.exit(1);
}
