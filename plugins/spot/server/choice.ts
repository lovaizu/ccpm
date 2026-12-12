// The form of a card of questions to choose, and its checks. The server, the mod, and the page
// import it, so it uses only what JavaScript itself has.
import { isObject, isText, WrongMessage } from "./message";

export type Option = { label: string; description: string };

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

export function isQuestions(value: unknown): value is Question[] {
  return Array.isArray(value) && value.length > 0 && value.every(isQuestion);
}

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
