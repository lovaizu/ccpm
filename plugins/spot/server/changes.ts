// Which changes to the files of the working folder the page is told of: each file's, once its
// writes pause, and none in git's own folder or in the one where spot keeps the work.
import { watch } from "node:fs";
import { WORK_FOLDER } from "./work";

// An editor's save, or git's checkout of a file, writes it more than once in a moment, and the page
// reads the file again for each change it's told of.
const PAUSE_MS = 50;

// git writes in its folder at each commit, and the server in its own at each change of the work.
function isLeftOut(path: string): boolean {
  return [".git", WORK_FOLDER].some((folder) => path === folder || path.startsWith(`${folder}/`));
}

/**
 * Calls `changed` with the path, from `folder`, of each file or folder under it that's written,
 * made, moved or removed, once no write to it has come for 50 ms. It leaves out what lies under
 * .git/ and .spot/, as each commit and each change of the work kept writes there.
 */
export function watchFiles(folder: string, changed: (path: string) => void): void {
  const waiting = new Map<string, ReturnType<typeof setTimeout>>();
  watch(folder, { recursive: true }, (_event, path) => {
    // Bun names no path, undefined, for some events, such as a file removed from the folder's top.
    if (typeof path !== "string" || isLeftOut(path)) return;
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
