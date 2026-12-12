// The form of a card of questions to choose, and its check. The server, the mod, and the page
// import it, so it uses only what JavaScript and the plugin's own files have.
import * as v from "../packages/valibot.js";
import { JsonObject, parsed, Text } from "./message";

const Option = JsonObject({ label: Text(), description: v.string() });

const Question = v.pipe(
  JsonObject({
    question: Text(),
    header: v.string(),
    options: v.pipe(v.array(Option), v.nonEmpty()),
    multiSelect: v.boolean(),
    recommended: v.string(),
  }),
  v.check(({ options, recommended }) => options.some(({ label }) => label === recommended)),
);

export type Question = v.InferOutput<typeof Question>;

export const Questions = v.pipe(v.array(Question), v.nonEmpty());

export function questionsIn(value: unknown): Question[] {
  return parsed(
    Questions,
    value,
    'a card\'s "questions" must be a list of { "question": <text>, "header": <text>, "options": [{ "label": <text>, "description": <text> }, ...], "multiSelect": <true or false>, "recommended": <the label of one of its options> }, each with one option or more',
  );
}
