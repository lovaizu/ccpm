import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as v from "../../packages/valibot.js";
import { JsonObject, parsed, WrongMessage } from "../../contract/message";
import { preferencesOf, type Preferences } from "../../contract/preferences";
import { KeptThread, type Thread } from "../../contract/thread";
import { viewOf, type View } from "../../contract/view";

export const WORK_FOLDER = ".spot";

export type KeptWork = { threads: Thread[]; view: View };

export type Storage = {
  readWork(): KeptWork;
  keepWork(work: KeptWork): void;
  readPreferences(): Preferences;
  keepPreferences(preferences: Preferences): void;
};

export class Unreadable extends Error {}

const THREADS = 'its "threads" must be the list of threads that spot wrote';

function workOf(value: unknown): KeptWork {
  const kept = parsed(
    JsonObject({ threads: v.unknown(), view: v.optional(v.unknown()) }),
    value,
    THREADS,
  );
  return { threads: parsed(v.array(KeptThread), kept.threads, THREADS), view: viewOf(kept.view) };
}

function readKept<T>(path: string, read: (value: unknown) => T): T | undefined {
  if (!existsSync(path)) return undefined;
  const unreadable = (wrong: string) =>
    new Unreadable(`${path} can't be read: ${wrong}. Fix the file or remove it`);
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
    /* istanbul ignore else -- the contract's checks throw WrongMessage alone */
    if (error instanceof WrongMessage) throw unreadable(error.message);
    /* istanbul ignore next */
    throw error;
  }
}

function writeKeptByRename(path: string, value: unknown): void {
  const next = `${path}.new`;
  writeFileSync(next, `${JSON.stringify(value, null, 2)}\n`);
  renameSync(next, path);
}

export function storageIn(top: string, data: string): Storage {
  const folder = join(top, WORK_FOLDER);
  const state = join(folder, "state.json");
  const preferences = join(data, "preferences.json");
  return {
    readWork: () => readKept(state, workOf) ?? { threads: [], view: { seen: [] } },
    keepWork(work) {
      if (!existsSync(folder)) {
        mkdirSync(folder);
        writeFileSync(join(folder, ".gitignore"), "*\n");
      }
      writeKeptByRename(state, work);
    },
    readPreferences: () => readKept(preferences, preferencesOf) ?? {},
    keepPreferences(kept) {
      mkdirSync(data, { recursive: true });
      writeKeptByRename(preferences, kept);
    },
  };
}
