// Which folders of the repository hold a file: every folder on its path, up to the repository's
// top.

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
