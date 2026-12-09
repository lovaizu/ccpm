// The diff of one file of the branch's pull request, which the page shows in PR mode, as a script of
// hooks/commands.ts's table.
//
// It takes `{ "base": <a commit's full hash, as scripts/pr.ts gives it>, "path": <a file's path from
// the repository's top> }` and writes `{ "diff": <text>, "sides": { "old": <text>, "new": <text> } or
// null }`: the file's unified diff from `base` to the working tree, or "" where the file is the same
// in both, and the file's whole text at `base` and in the working tree, from which the page shows the
// lines that the diff leaves out, or null where it has none to show. It refuses, writing why to its
// standard error and exiting with 1, what git can't diff, a folder that holds a change, and a binary
// diff or one of more than 1 MiB, and gives "" with no sides for a folder that holds none.
import { rootOf } from "../server/root";

// A larger diff would make the page slow to draw, and the mod reads at most 4 MiB of what a script
// writes, which a diff and the sides of its file as JSON may pass.
const MOST_BYTES = 1024 * 1024;
// The most lines of context that git takes, which holds every line of a file, so that the diff with
// it holds each side of the file whole.
const WHOLE_FILE = "--unified=2147483647";
// --no-color, --no-ext-diff and the prefixes undo the user's settings that would change what the
// page reads.
const LOOK = ["--no-color", "--no-ext-diff", "--src-prefix=a/", "--dst-prefix=b/"];
// A full hash alone, which git can't take for an option either.
const FULL_HASH = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
// How git tells a binary file in place of its lines.
const BINARY = /^Binary files .* differ$/m;

class Refusal extends Error {}

/** The file's whole text at the base, `old`, and in the working tree, `new`. */
type Sides = { old: string; new: string };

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

// git diff exits with 1 where it finds a change.
function git(args: string[], { base, path }: { base: string; path: string }): Buffer {
  const ran = Bun.spawnSync(["git", ...args], { cwd: rootOf() });
  if (ran.exitCode > 1) {
    throw new Refusal(
      `git can't give the diff of ${path} since ${base}: ${ran.stderr.toString().trim()}`,
    );
  }
  return ran.stdout;
}

// The files that `path` names, by the git commands that list the pull request's files in
// scripts/pr.ts, so that a change to them changes both. --literal-pathspecs takes the path as it is,
// where a pathspec would take * for any text.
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

function firstHunk(lines: string[]): number {
  return lines.findIndex((line) => line.startsWith("@@ "));
}

// git quotes a path with an unusual character and puts a tab after one with a space, where the page
// takes the path as pr gives it.
function withPath(diff: string, path: string): string {
  const lines = diff.split("\n");
  const hunk = firstHunk(lines);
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

const SIDES_OF: Record<string, (keyof Sides)[]> = {
  "-": ["old"],
  "+": ["new"],
  " ": ["old", "new"],
};

function sidesIn(body: string[]): Sides {
  const sides: Sides = { old: "", new: "" };
  // The sides of the line before, which git's note of a missing line's end is on.
  let on: (keyof Sides)[] = [];
  for (const line of body) {
    if (line.startsWith("\\")) {
      for (const side of on) sides[side] = sides[side].slice(0, -1);
      continue;
    }
    // The diff's text ends with a line's end, after which "" lies on no side.
    on = SIDES_OF[line.slice(0, 1)] ?? [];
    for (const side of on) sides[side] += `${line.slice(1)}\n`;
  }
  return sides;
}

// /dev/null names the side where the file isn't, as in a diff of one side whole.
function sidesOf(whole: string): Sides | null {
  const lines = whole.split("\n");
  const hunk = firstHunk(lines);
  if (hunk === -1) return null;
  const header = lines.slice(0, hunk);
  if (header.includes("--- /dev/null") || header.includes("+++ /dev/null")) return null;
  const sides = sidesIn(lines.slice(hunk + 1));
  return Buffer.byteLength(sides.old) + Buffer.byteLength(sides.new) > MOST_BYTES ? null : sides;
}

function diffOf(params: { base: string; path: string }): { diff: string; sides: Sides | null } {
  const { base, path } = params;
  const { changed, added } = filesOf(params);
  if ([...changed, ...added].some((file) => file !== path)) {
    throw new Refusal(
      `${path} is a folder; "path" must be the path of a file from the repository's top, as pr gives it`,
    );
  }
  const sinceBase = (context: string[]) =>
    git(["--literal-pathspecs", "diff", ...LOOK, ...context, base, "--", path], params);
  // git diff leaves out a file that git doesn't hold yet, which --no-index diffs from nothing.
  const stdout =
    added.length === 0
      ? sinceBase([])
      : git(["diff", "--no-index", ...LOOK, "--", "/dev/null", path], params);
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
  // A file that git doesn't hold yet is added whole, and "" shows no line of the file.
  const sides =
    added.length === 0 && diff !== "" ? sidesOf(sinceBase([WHOLE_FILE]).toString()) : null;
  return { diff: withPath(diff, path), sides };
}

try {
  console.log(JSON.stringify(diffOf(paramsOf(await Bun.stdin.text()))));
} catch (error) {
  /* istanbul ignore if -- the checks and git refuse by Refusal alone */
  if (!(error instanceof Refusal)) throw error;
  console.error(`spot: diff: ${error.message}`);
  process.exit(1);
}
