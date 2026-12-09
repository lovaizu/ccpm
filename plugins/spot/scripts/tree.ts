// The repository's files, which the page shows as a tree, as a script of hooks/commands.ts's table.
//
// It writes `{ "paths": [...] }`: each file that git holds or would add, by its path from the
// repository's top. Where git can't list them, as outside a repository, it writes why to its
// standard error and exits with 1.
import { rootOf } from "../server/root";

const root = rootOf();

// -z keeps each path as it is, where git would quote one with an unusual character. --others with
// --exclude-standard adds the files that git doesn't hold yet and that .gitignore doesn't leave out.
const listed = Bun.spawnSync(
  ["git", "ls-files", "-z", "--cached", "--others", "--exclude-standard"],
  { cwd: root },
);
if (listed.exitCode !== 0) {
  console.error(
    `spot: tree: git can't list the files of ${root}: ${listed.stderr.toString().trim()}`,
  );
  process.exit(1);
}
// A file in conflict stands in the index once for each side. git lists the files not yet added
// after the others, and the tree shows the files of each folder in the order given.
const paths = [...new Set(listed.stdout.toString().split("\0"))]
  .filter((path) => path !== "")
  .sort();
console.log(JSON.stringify({ paths }));
