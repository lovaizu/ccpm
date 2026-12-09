// Which folder spot works in, and which files of it spot shows: the top of the git repository that
// the session's working folder lies in, whatever folder of it the session has moved to, so that the
// page names each file by one path, and only a file that truly lies in that folder, through any
// link, refusing a request for any other.
import { realpathSync, statSync } from "node:fs";
import { join, sep } from "node:path";

/**
 * Gives the top of the git repository that `folder` lies in, or `folder` itself where git finds no
 * repository there, as git then can't list its files, which scripts/tree.ts says.
 */
export function rootOf(folder: string = process.cwd()): string {
  const ran = Bun.spawnSync(["git", "rev-parse", "--show-toplevel"], { cwd: folder });
  const top = ran.stdout.toString().trim();
  return ran.exitCode === 0 && top !== "" ? top : folder;
}

/** The path names no file of the repository: none at all, or a folder. Its message says which. */
export class NoSuchFile extends Error {}

/** The path leads outside the repository, by `..` or through a link. Its message says so. */
export class Outside extends Error {}

/**
 * Gives the real path, through any link, of the file at `path`, a path from the top of the
 * repository `folder`. Throws NoSuchFile where nothing lies at `path` or a folder does, and Outside
 * where it leads out of `folder`, so that a link can't lead the page outside the repository.
 */
export function realPathOf(path: string, folder: string): string {
  const top = realpathSync(folder);
  let real: string;
  try {
    real = realpathSync(join(top, path));
  } catch (error) {
    if ((error as { code?: string }).code !== "ENOENT") throw error;
    throw new NoSuchFile(`${path} is no file of ${top}`);
  }
  if (!real.startsWith(top + sep)) throw new Outside(`${path} lies outside ${top}`);
  if (!statSync(real).isFile()) throw new NoSuchFile(`${path} is a folder, not a file`);
  return real;
}

/** Gives the refusal of a request, with `status` and the text `spot: ` and `message`. */
export function refusal(status: number, message: string): Response {
  return new Response(`spot: ${message}`, { status });
}

/**
 * Gives what `read` gives, such as the real path that realPathOf() gives, or, where it throws, the
 * refusal of the request for that file with the error's message: with 404 for NoSuchFile, and with
 * 403 for Outside. Any other error passes as it is.
 */
export function realOrRefusal(read: () => string): string | Response {
  try {
    return read();
  } catch (error) {
    if (error instanceof NoSuchFile) return refusal(404, error.message);
    if (error instanceof Outside) return refusal(403, error.message);
    throw error;
  }
}
