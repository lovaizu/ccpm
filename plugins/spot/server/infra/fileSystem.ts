// How files are read and watched.
import { readFileSync, realpathSync, statSync, watch } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { hasCode } from "../../contract/message";
import { WORK_FOLDER } from "./storage";

export type FileSystem = {
  /** Of a path from the repository's top. Undefined where nothing is there. */
  realPath(path: string): string | undefined;
  isFile(real: string): boolean;
  sizeBytes(real: string): number;
  bytes(real: string): Promise<Uint8Array<ArrayBuffer>>;
  /**
   * The file as it's sent, as Bun answers a Range request for it alone, and names it where the
   * browser doesn't know its type.
   */
  file(real: string): Bun.BunFile;
  keybindingsPath: string;
  keybindings(): string | undefined;
  watch(changed: (path: string) => void): void;
};

// An editor's save, or git's checkout of a file, writes it more than once in a moment, and the page
// reads the file again for each change it's told of.
const PAUSE_MS = 50;

// Each commit and each change of the work kept writes there.
function isLeftOut(path: string): boolean {
  return [".git", WORK_FOLDER].some((folder) => path === folder || path.startsWith(`${folder}/`));
}

function unlessMissing<T>(read: () => T): T | undefined {
  try {
    return read();
  } catch (error) {
    if (hasCode(error, "ENOENT")) return undefined;
    throw error;
  }
}

export function fileSystemIn(top: string, home: string = homedir()): FileSystem {
  const keybindingsPath = join(home, ".claude", "keybindings.json");
  return {
    realPath: (path) => unlessMissing(() => realpathSync(join(top, path))),
    isFile: (real) => statSync(real).isFile(),
    sizeBytes: (real) => statSync(real).size,
    bytes: (real) => Bun.file(real).bytes(),
    file: (real) => Bun.file(real),
    keybindingsPath,
    keybindings: () => unlessMissing(() => readFileSync(keybindingsPath, "utf8")),
    watch(changed) {
      const waiting = new Map<string, ReturnType<typeof setTimeout>>();
      watch(top, { recursive: true }, (_event, path) => {
        // Bun names no path, undefined, for some events, such as a file removed from the folder's
        // top.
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
    },
  };
}
