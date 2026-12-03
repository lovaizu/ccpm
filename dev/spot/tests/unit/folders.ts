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

/** The environment in which git reads none of the machine's or the user's settings. */
export const GIT_ENV = {
  ...(process.env as Record<string, string>),
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
};
