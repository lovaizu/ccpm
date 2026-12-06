// The folders that a test makes for itself, in the system's temporary folder under a name that
// starts with spot's, and removes once it ends.
import { afterEach } from "bun:test";
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const made: string[] = [];
afterEach(() => {
  for (const folder of made.splice(0)) rmSync(folder, { recursive: true, force: true });
});

/** Gives a new, empty folder, by its real path, which goes once the test ends. */
export function newFolder(): string {
  const folder = realpathSync(mkdtempSync(join(tmpdir(), "spot-test-")));
  made.push(folder);
  return folder;
}

/**
 * Gives the top of a new git repository with no commit, in a folder of newFolder(), its git set
 * to read none of the machine's settings.
 */
export function newRepository(): string {
  const top = join(newFolder(), "repo");
  mkdirSync(top);
  Bun.spawnSync(["git", "init", "-q", top], { env: GIT_ENV });
  return top;
}

/**
 * Runs git in `folder`, as a user with a name, set as GIT_ENV sets it, and gives what it wrote,
 * with no space or line ending around it. Throws, with git's words, where git fails.
 */
export function git(folder: string, ...args: string[]): string {
  const ran = Bun.spawnSync(["git", "-c", "user.name=t", "-c", "user.email=t@t", ...args], {
    cwd: folder,
    env: GIT_ENV,
  });
  if (ran.exitCode !== 0) throw new Error(ran.stderr.toString());
  return ran.stdout.toString().trim();
}

/** The environment in which git reads none of the machine's or the user's settings. */
export const GIT_ENV = {
  ...(process.env as Record<string, string>),
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
};
