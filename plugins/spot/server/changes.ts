// Which changes to the files of the working folder the page is told of: each file's, once its
// writes pause, and none in git's own folder.
import { watch } from "node:fs";

// An editor's save, or git's checkout of a file, writes it more than once in a moment, and the page
// reads the file again for each change it's told of.
const PAUSE_MS = 50;

function isGits(path: string): boolean {
  return path === ".git" || path.startsWith(".git/");
}

/**
 * Calls `changed` with the path, from `folder`, of each file or folder under it that's written,
 * made, moved or removed, once no write to it has come for 50 ms. It leaves out what lies under
 * .git/, as each commit writes there.
 */
export function watchFiles(folder: string, changed: (path: string) => void): void {
  const waiting = new Map<string, ReturnType<typeof setTimeout>>();
  watch(folder, { recursive: true }, (_event, path) => {
    // Bun names no path, undefined, for some events, such as a file removed from the folder's top.
    if (typeof path !== "string" || isGits(path)) return;
    clearTimeout(waiting.get(path));
    waiting.set(
      path,
      setTimeout(() => {
        waiting.delete(path);
        changed(path);
      }, PAUSE_MS),
    );
  });
}
