// Which folder spot works in, and which files of it spot shows: the top of the git repository that
// the session's working folder lies in, whatever folder of it the session has moved to, so that the
// page names each file by one path, and only a file that truly lies in that folder, through any
// link, refusing a request for any other.
import { realpathSync, statSync } from "node:fs";
import { join, sep } from "node:path";
import { hasCode } from "../contract/message";

/**
 * Outside a git repository, the folder itself, so that scripts/tree.ts says why git lists no file.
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

export function realPathOf(path: string, folder: string): string {
  const top = realpathSync(folder);
  let real: string;
  try {
    real = realpathSync(join(top, path));
  } catch (error) {
    if (!hasCode(error, "ENOENT")) throw error;
    throw new NoSuchFile(`${path} is no file of ${top}`);
  }
  if (!real.startsWith(top + sep)) throw new Outside(`${path} lies outside ${top}`);
  if (!statSync(real).isFile()) throw new NoSuchFile(`${path} is a folder, not a file`);
  return real;
}

export function refusal(status: number, message: string): Response {
  return new Response(`spot: ${message}`, { status });
}

export function realOrRefusal(read: () => string): string | Response {
  try {
    return read();
  } catch (error) {
    if (error instanceof NoSuchFile) return refusal(404, error.message);
    if (error instanceof Outside) return refusal(403, error.message);
    throw error;
  }
}
