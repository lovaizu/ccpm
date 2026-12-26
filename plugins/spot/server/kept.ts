// How a file that spot keeps across its server's runs is read and written, so that a run stopped in
// the middle of a write leaves the file as it was before.
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { WrongMessage } from "../contract/message";

/** A kept file that the server can't start with, named with what to do. */
export class Unreadable extends Error {}

export function readKept<T>(path: string, read: (value: unknown) => T): T | undefined {
  if (!existsSync(path)) return undefined;
  const unreadable = (wrong: string) =>
    new Unreadable(
      `${path} can't be read: ${wrong}. Fix the file or remove it, then run /spot:up again`,
    );
  let value: unknown;
  try {
    value = JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    if (error instanceof SyntaxError) throw unreadable("it must be JSON");
    throw error;
  }
  try {
    return read(value);
  } catch (error) {
    if (error instanceof WrongMessage) throw unreadable(error.message);
    throw error;
  }
}

export function writeKept(path: string, value: unknown): void {
  const next = `${path}.new`;
  writeFileSync(next, `${JSON.stringify(value, null, 2)}\n`);
  renameSync(next, path);
}
