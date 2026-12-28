export type Git = {
  top: string;
  branch(): Promise<string | undefined>;
  files(): Promise<string[]>;
  mergeBase(upstream: string): Promise<string>;
  changedSince(base: string, path?: string): Promise<{ changed: string[]; added: string[] }>;
  diff(base: string, path: string, context?: "whole file"): Promise<Buffer>;
  diffFromNothing(path: string): Promise<Buffer>;
};

class GitFailed extends Error {
  readonly code = "EGIT";
}

const UNDO_USER_DIFF_SETTINGS = [
  "--no-color",
  "--no-ext-diff",
  "--src-prefix=a/",
  "--dst-prefix=b/",
];
const WHOLE_FILE = "--unified=2147483647";
const NOT_YET_HELD_NOR_IGNORED = ["ls-files", "-z", "--others", "--exclude-standard"];

function topOf(folder: string): string {
  const ran = Bun.spawnSync(["git", "rev-parse", "--show-toplevel"], {
    cwd: folder,
    env: process.env,
  });
  const top = ran.stdout.toString().trim();
  return ran.exitCode === 0 && top !== "" ? top : folder;
}

export function gitIn(folder: string): Git {
  const top = topOf(folder);

  async function run(args: string[], mostExitCode = 0): Promise<Buffer> {
    const ran = Bun.spawn(["git", ...args], {
      cwd: top,
      env: process.env,
      stdout: "pipe",
      stderr: "pipe",
    });
    const [stdout, stderr, exitCode] = await Promise.all([
      new Response(ran.stdout).arrayBuffer(),
      new Response(ran.stderr).text(),
      ran.exited,
    ]);
    if (exitCode > mostExitCode) throw new GitFailed(stderr.trim());
    return Buffer.from(stdout);
  }

  async function listed(args: string[]): Promise<string[]> {
    return (await run(args))
      .toString()
      .split("\0")
      .filter((path) => path !== "");
  }

  return {
    top,
    async branch() {
      try {
        return (await run(["branch", "--show-current"])).toString().trim() || undefined;
      } catch (error) {
        if (error instanceof GitFailed) return undefined;
        throw error;
      }
    },
    files: () => listed(["ls-files", "-z", "--cached", "--others", "--exclude-standard"]),
    mergeBase: async (upstream) => (await run(["merge-base", "HEAD", upstream])).toString().trim(),
    async changedSince(base, path) {
      const only = path === undefined ? [] : ["--", path];
      return {
        changed: await listed([
          "--literal-pathspecs",
          ...["diff", "--name-only", "-z", "--no-renames", base],
          ...only,
        ]),
        added: await listed(["--literal-pathspecs", ...NOT_YET_HELD_NOR_IGNORED, ...only]),
      };
    },
    diff(base, path, context) {
      const whole = context === undefined ? [] : [WHOLE_FILE];
      return run(
        ["--literal-pathspecs", "diff", ...UNDO_USER_DIFF_SETTINGS, ...whole, base, "--", path],
        1,
      );
    },
    diffFromNothing: (path) =>
      run(["diff", "--no-index", ...UNDO_USER_DIFF_SETTINGS, "--", "/dev/null", path], 1),
  };
}
