// Which folders of the repository hold a file: every folder on its path, up to the repository's
// top.

/**
 * Gives the path of each folder that holds any file of `paths`, given from the repository's top, at
 * every level, such as `dev` and `dev/spot` for `dev/spot/README.md`; none for a file at the top,
 * and none where `paths` is empty.
 */
export function foldersHolding(paths: Iterable<string>): Set<string> {
  const folders = new Set<string>();
  for (const path of paths) {
    let end = path.indexOf("/");
    while (end !== -1) {
      folders.add(path.slice(0, end));
      end = path.indexOf("/", end + 1);
    }
  }
  return folders;
}
