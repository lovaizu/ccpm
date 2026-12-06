// The diff of one file of the branch's pull request, which the page shows in PR mode. The command
// table runs it as `bun scripts/diff.ts` in the session's working folder, with the command's
// parameters as JSON on its standard input, and takes what it writes to its standard output, as
// JSON, as the result.
//
// It takes `{ "base": <the commit's full hash that scripts/pr.ts gives>, "path": <a file's path
// from the repository's top> }` and writes `{ "diff": <text> }`: the file's unified diff from `base`
// to the working tree, as git writes it with none of the user's settings of its look, the paths
// after a/ and b/, or "" where the file is the same in both, whatever folder of the repository the
// session is in. It refuses, writing why to its standard error and exiting with 1, a base or a path
// that git can't diff, and the diff of a binary file or of more than 1 MiB.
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

function diffOf({ base, path }: { base: string; path: string }): string {
  // --literal-pathspecs takes the path as it is, where a pathspec would take * for any text.
  // --no-color, --no-ext-diff and the prefixes undo the user's settings that would change what the
  // page reads.
  const ran = Bun.spawnSync(
    [
      "git",
      "--literal-pathspecs",
      "diff",
      "--no-color",
      "--no-ext-diff",
      "--src-prefix=a/",
      "--dst-prefix=b/",
      base,
      "--",
      path,
    ],
    { cwd: rootOf() },
  );
  if (ran.exitCode !== 0) {
    throw new Refusal(
      `git can't give the diff of ${path} since ${base}: ${ran.stderr.toString().trim()}`,
    );
  }
  const bytes = ran.stdout.byteLength;
  if (bytes > MOST_BYTES) {
    throw new Refusal(
      `the diff of ${path} holds ${bytes} bytes; spot shows diffs of at most ${MOST_BYTES}`,
    );
  }
  const diff = ran.stdout.toString();
  if (BINARY.test(diff)) {
    throw new Refusal(`${path} is a binary file; spot shows the diffs of text files only`);
  }
  return diff;
}

try {
  console.log(JSON.stringify({ diff: diffOf(paramsOf(await Bun.stdin.text())) }));
} catch (error) {
  /* istanbul ignore if -- the checks and git refuse by Refusal alone */
  if (!(error instanceof Refusal)) throw error;
  console.error(`spot: diff: ${error.message}`);
  process.exit(1);
}
