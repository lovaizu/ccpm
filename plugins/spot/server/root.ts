// Which folder spot works in: the top of the git repository that the session's working folder lies
// in, whatever folder of it the session has moved to, so that the page names each file by one path.

/**
 * Gives the top of the git repository that `folder` lies in, or `folder` itself where git finds no
 * repository there, as git then can't list its files, which scripts/tree.ts says.
 */
export function rootOf(folder: string = process.cwd()): string {
  const ran = Bun.spawnSync(["git", "rev-parse", "--show-toplevel"], { cwd: folder });
  const top = ran.stdout.toString().trim();
  return ran.exitCode === 0 && top !== "" ? top : folder;
}
