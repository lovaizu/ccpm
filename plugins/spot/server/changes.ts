// Which changes to the files of the repository the page is told of.
import { watch } from "node:fs";
import { WORK_FOLDER } from "./work";

// An editor's save, or git's checkout of a file, writes it more than once in a moment, and the page
// reads the file again for each change it's told of.
const PAUSE_MS = 50;

// Each commit and each change of the work kept writes there.
function isLeftOut(path: string): boolean {
  return [".git", WORK_FOLDER].some((folder) => path === folder || path.startsWith(`${folder}/`));
}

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
