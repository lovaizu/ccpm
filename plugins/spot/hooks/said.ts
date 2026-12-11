// What a worker writes to its thread by spot's tool thread: the tool as the worker reads it, and the
// forms of what the tool takes.
import { questionsIn, type Question } from "../server/choice";
import { WrongMessage } from "../server/message";

const OPTION = {
  type: "object",
  properties: { label: { type: "string" }, description: { type: "string" } },
  required: ["label", "description"],
  additionalProperties: false,
};

const QUESTION = {
  type: "object",
  properties: {
    question: { type: "string" },
    header: { type: "string", description: "A short tag of the question." },
    options: { type: "array", minItems: 1, items: OPTION },
    multiSelect: { type: "boolean", description: "Whether the user may pick several options." },
    recommended: { type: "string", description: "The label of the option that you recommend." },
  },
  required: ["question", "header", "options", "multiSelect", "recommended"],
  additionalProperties: false,
};

/** What the worker reads of the tool. */
export const THREAD_DESCRIPTION =
  "Writes to the thread of the comment that you work on, on spot's page, where the user reads it beside the file: `text`, your words, or `questions`, a card that the user picks from. Give one of the two.";

/** The tool's input, as the worker writes it. */
export const THREAD_INPUT = {
  type: "object",
  properties: {
    text: { type: "string" },
    questions: { type: "array", minItems: 1, items: QUESTION },
  },
  additionalProperties: false,
};

/** What a worker writes to its thread: words, or a card of questions. */
export type Said = { text: string } | { questions: Question[] };

/**
 * Gives what the tool's call `input` writes: `{ text }`, its spaces at either end left off, or
 * `{ questions }` as questionsIn of server/choice.ts reads them. Throws WrongMessage, naming what the
 * tool takes, where the input holds neither, both, words of no text, or questions in another form.
 */
export function saidOf(input: Record<string, unknown>): Said {
  const { text, questions } = input;
  if (questions !== undefined && text === undefined) return { questions: questionsIn(questions) };
  if (questions !== undefined || typeof text !== "string" || text.trim() === "") {
    throw new WrongMessage(
      'the thread takes one of "text", your words, or "questions", a card for the user to pick from',
    );
  }
  return { text: text.trim() };
}
