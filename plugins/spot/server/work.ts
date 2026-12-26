// What spot keeps of the work in the repository's .spot/, so that the next run of its server goes
// on where the user left off, and its form on disk.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as v from "../packages/valibot.js";
import { readKept, writeKept } from "./kept";
import { JsonObject, parsed } from "../contract/message";
import { KeptThread, type Thread } from "../contract/thread";
import { viewOf, type View } from "../contract/view";

export const WORK_FOLDER = ".spot";

export type Work = { threads: Thread[]; view: View };

const THREADS = 'its "threads" must be the list of threads that spot wrote';

function workOf(value: unknown): Work {
  const kept = parsed(
    JsonObject({ threads: v.unknown(), view: v.optional(v.unknown()) }),
    value,
    THREADS,
  );
  return { threads: parsed(v.array(KeptThread), kept.threads, THREADS), view: viewOf(kept.view) };
}

export function readWork(folder: string): Work {
  return (
    readKept(join(folder, WORK_FOLDER, "state.json"), workOf) ?? {
      threads: [],
      view: { seen: [] },
    }
  );
}

export function writeWork(folder: string, work: Work): void {
  const kept = join(folder, WORK_FOLDER);
  if (!existsSync(kept)) {
    mkdirSync(kept);
    // The folder's own, so that git leaves it out in any repository, without a line of the user's.
    writeFileSync(join(kept, ".gitignore"), "*\n");
  }
  writeKept(join(kept, "state.json"), work);
}
