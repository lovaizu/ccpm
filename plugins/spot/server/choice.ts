// The form of a card of questions to choose, and its checks. The server, the mod, and the page
// import it, so it uses only what JavaScript itself has.
import { isObject, isText, WrongMessage } from "./message";

/** An option of a question, its label as the worker wrote it. */
export type Option = { label: string; description: string };

/**
 * A question of a card: its text, the short header that tags it, its options, whether the user may
 * pick several, and `recommended`, the label of the option that the worker recommends, one of
 * `options`.
 */
export type Question = {
  question: string;
  header: string;
  options: Option[];
  multiSelect: boolean;
  recommended: string;
};

function isOption(value: unknown): value is Option {
  return isObject(value) && isText(value.label) && typeof value.description === "string";
}

function isQuestion(value: unknown): value is Question {
  return (
    isObject(value) &&
    isText(value.question) &&
    typeof value.header === "string" &&
    Array.isArray(value.options) &&
    value.options.length > 0 &&
    value.options.every(isOption) &&
    typeof value.multiSelect === "boolean" &&
    value.options.some((option: Option) => option.label === value.recommended)
  );
}

/** Gives whether `value` is a list of one question or more, each as questionsIn takes it. */
export function isQuestions(value: unknown): value is Question[] {
  return Array.isArray(value) && value.length > 0 && value.every(isQuestion);
}

/**
 * Gives the questions of `value`, with only what Question holds of each. Throws WrongMessage,
 * naming what it accepts, where `value` isn't one question or more, each with one option or more
 * and the label of one of them as the one recommended.
 */
export function questionsIn(value: unknown): Question[] {
  if (!isQuestions(value)) {
    throw new WrongMessage(
      'a card\'s "questions" must be a list of { "question": <text>, "header": <text>, "options": [{ "label": <text>, "description": <text> }, ...], "multiSelect": <true or false>, "recommended": <the label of one of its options> }, each with one option or more',
    );
  }
  return value.map(({ question, header, options, multiSelect, recommended }) => ({
    question,
    header,
    options: options.map(({ label, description }) => ({ label, description })),
    multiSelect,
    recommended,
  }));
}
