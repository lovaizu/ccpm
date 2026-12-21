// Where the user stands in the work, as the page tells it, and its check. The page, which reads it
// back, imports it too, so it uses only what JavaScript and the plugin's own files have.
import * as v from "../packages/valibot.js";
import { JsonObject, parsed, Text } from "./message";
import { Lines } from "./thread";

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
  'a view\'s "open" must be { "kind": "thread", "id": <a thread\'s id> }, or { "kind": "form" } with "range": { "start": <line>, "end": <line> } where it is on lines, and "cell": { "column": <column>, "header": <text>, "text": <text> } where it is on a table\'s cell, and "jsonPath": <the path in the JSON, such as values[2]> where it is on a part of a JSON file, and "text": <text> where it is on the text that the user selected on them, or left out where no card is open';

const SEEN = 'a view\'s "seen" must be a list of the ids of messages';

/**
 * Where the user stands in the work, as the page tells it: the ids of the workers' messages that
 * the user has seen, the path of the file picked, from the repository's top, the
 * card open in the lane of that file, whether a Markdown, an HTML, or a JSON file shows rendered,
 * true or absent, or as its source lines, false, and the mode, PR, `"pr"`, where the page shows the
 * pull request's diff, or absent where it shows the repository's files, Local.
 */
const View = JsonObject(
  {
    seen: v.array(Text(SEEN), SEEN),
    picked: v.optional(
      Text("a view's \"picked\" must be the path of a file from the repository's top, or left out"),
    ),
    rendered: v.optional(
      v.boolean(
        'a view\'s "rendered" must be false where a Markdown, an HTML, or a JSON file shows its source lines, true or left out where it shows rendered',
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
