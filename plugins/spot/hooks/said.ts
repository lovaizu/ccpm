// What a worker writes to its thread by spot's tool thread.
import { saidIn, type Said } from "../contract/thread";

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

export const THREAD_DESCRIPTION =
  "Writes to the thread of the comment that you work on, on spot's page, where the user reads it beside the file: `text`, your words, or `questions`, a card that the user picks from. Give one of the two.";

export const THREAD_INPUT = {
  type: "object",
  properties: {
    text: { type: "string" },
    questions: { type: "array", minItems: 1, items: QUESTION },
  },
  additionalProperties: false,
};

export function saidOf(input: Record<string, unknown>): Said {
  return saidIn(
    input,
    'the thread takes one of "text", your words, or "questions", a card for the user to pick from',
  );
}
