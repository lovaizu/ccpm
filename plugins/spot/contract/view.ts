import * as v from "../packages/valibot.js";
import { JsonObject, parsed, Text } from "./message";
import { LineRange } from "./thread";

const Open = v.union([
  JsonObject({ kind: v.literal("form"), range: v.optional(LineRange) }),
  JsonObject({ kind: v.literal("thread"), id: Text() }),
]);

export type Open = v.InferOutput<typeof Open>;

const OPEN =
  'a view\'s "open" must be { "kind": "thread", "id": <a thread\'s id> }, or { "kind": "form" } with "range": { "start": <line>, "end": <line> } where it is on lines, and "cell": { "column": <column>, "header": <text>, "text": <text> } where it is on a table\'s cell, and "jsonPath": <the path in the JSON, such as values[2]> where it is on a part of a JSON file, and "text": <text> where it is on the text that the user selected on them, or left out where no card is open';

const SEEN = 'a view\'s "seen" must be a list of the ids of messages';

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
    open: v.optional(v.unknown()),
  },
  "a view must be a JSON object",
);

export type View = Omit<v.InferOutput<typeof View>, "open"> & { open?: Open };

export function viewOf(value: unknown): View {
  const { open, ...view } = parsed(View, value);
  return open === undefined ? view : { ...view, open: parsed(Open, open, OPEN) };
}
