import { readFileSync, realpathSync, statSync, watch } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { hasCode } from "../../contract/message";
import { WORK_FOLDER } from "./storage";

export type FileSystem = {
  realPath(path: string): string | undefined;
  isFile(real: string): boolean;
  sizeBytes(real: string): number;
  bytes(real: string): Promise<Uint8Array<ArrayBuffer>>;
  file(real: string): Bun.BunFile;
  keybindingsPath: string;
  keybindings(): string | undefined;
  watch(changed: (path: string) => void): void;
};

const ONE_SAVE_PAUSE_MS = 50;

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
        if (typeof path !== "string" || isLeftOut(path)) return;
        clearTimeout(waiting.get(path));
        waiting.set(
          path,
          setTimeout(() => {
            waiting.delete(path);
            changed(path);
          }, ONE_SAVE_PAUSE_MS),
        );
      });
    },
  };
}
