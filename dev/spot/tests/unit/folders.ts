import { afterEach } from "bun:test";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const made: string[] = [];
afterEach(() => {
  for (const folder of made.splice(0)) rmSync(folder, { recursive: true, force: true });
});

export function newFolder(): string {
  const folder = realpathSync(mkdtempSync(join(tmpdir(), "spot-test-")));
  made.push(folder);
  return folder;
}

export function newRepository(): string {
  const top = join(newFolder(), "repo");
  mkdirSync(top);
  Bun.spawnSync(["git", "init", "-q", top], { env: GIT_ENV });
  return top;
}

export function git(folder: string, ...args: string[]): string {
  const ran = Bun.spawnSync(["git", "-c", "user.name=t", "-c", "user.email=t@t", ...args], {
    cwd: folder,
    env: GIT_ENV,
  });
  if (ran.exitCode !== 0) throw new Error(ran.stderr.toString());
  return ran.stdout.toString().trim();
}

export function committedRepository(files: Record<string, string>): string {
  const top = newRepository();
  for (const [path, text] of Object.entries(files)) writeFileSync(join(top, path), text);
  git(top, "add", "-A");
  git(top, "commit", "-q", "--allow-empty", "-m", "base");
  return top;
}

/** A clone on a branch of its own, `base` being the commit where it left its origin's main. */
export function newClone(files: Record<string, string>): {
  top: string;
  origin: string;
  base: string;
} {
  const origin = committedRepository(files);
  git(origin, "branch", "-M", "main");
  const top = join(newFolder(), "clone");
  git(origin, "clone", "-q", origin, top);
  git(top, "checkout", "-q", "-b", "feature");
  return { top, origin, base: git(top, "rev-parse", "HEAD") };
}

/** So that a case's git reads none of the machine's or the user's settings. */
export const OWN_GIT = { GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" };

export const GIT_ENV = { ...process.env, ...OWN_GIT };
