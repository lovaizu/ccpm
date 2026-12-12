// What spot keeps of the work in the repository's .spot/, so that the next run of its server goes
// on where the user left off, and its form on disk.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as v from "../packages/valibot.js";
import { readKept, writeKept } from "./kept";
import { JsonObject, parsed, Text } from "./message";
import { KeptThread, Lines, type Thread } from "./thread";

export const WORK_FOLDER = ".spot";

/**
 * The card open in the lane: the comment form's, on `range` or on the whole file where `range` is
 * absent, or the thread `id`'s.
 */
const Open = v.union([
  JsonObject({ kind: v.literal("form"), range: v.optional(Lines) }),
  JsonObject({ kind: v.literal("thread"), id: Text() }),
]);

export type Open = v.InferOutput<typeof Open>;

const OPEN =
  'a view\'s "open" must be { "kind": "thread", "id": <a thread\'s id> }, or { "kind": "form" } with "range": { "start": <line>, "end": <line> } where it is on lines, and "cell": { "column": <column>, "header": <text>, "text": <text> } where it is on a table\'s cell, and "text": <text> where it is on the text that the user selected on them, or left out where no card is open';

const SEEN = 'a view\'s "seen" must be a list of the ids of messages';

/**
 * Where the user stands in the work, as the page tells it: the ids of the workers' messages that
 * the user has seen, the path of the file picked, from the repository's top, the
 * card open in the lane of that file, whether a Markdown or an HTML file shows rendered, true or
 * absent, or as its source lines, false, and the mode, PR, `"pr"`, where the page shows the pull
 * request's diff, or absent where it shows the repository's files, Local.
 */
const View = JsonObject(
  {
    seen: v.array(Text(SEEN), SEEN),
    picked: v.optional(
      Text("a view's \"picked\" must be the path of a file from the repository's top, or left out"),
    ),
    rendered: v.optional(
      v.boolean(
        'a view\'s "rendered" must be false where a Markdown or an HTML file shows its source lines, true or left out where it shows rendered',
      ),
    ),
    mode: v.optional(
      v.literal(
        "pr",
        'a view\'s "mode" must be "pr" where the page shows the pull request\'s diff, or left out where it shows the repository\'s files',
      ),
    ),
    // Read apart, by Open, so that a wrong card names the whole form of "open", where the lines'
    // own messages would name a comment's.
    open: v.optional(v.unknown()),
  },
  "a view must be a JSON object",
);

export type View = Omit<v.InferOutput<typeof View>, "open"> & { open?: Open };

export function viewOf(value: unknown): View {
  const { open, ...view } = parsed(View, value);
  return open === undefined ? view : { ...view, open: parsed(Open, open, OPEN) };
}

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
