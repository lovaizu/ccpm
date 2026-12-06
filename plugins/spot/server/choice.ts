// The form of a card that shows a question to choose, which Claude Code asks in the turn of a
// comment or reply, and its checks: each question with the options it offers, and how the card
// ended, with the answers that reached Claude Code. The server, which keeps it, the mod, which
// sends its questions, and the page, which reads it, import it, so it uses only what JavaScript
// itself has.
import { isObject, isText, WrongMessage } from "./message";

/** An option of a question: its label, as Claude Code wrote it, and what it means. */
export type Option = { label: string; description: string };

/**
 * A question of AskUserQuestion, as the card shows it: its text, its short header, its options, and
 * whether the user picks more than one.
 */
export type Question = {
  question: string;
  header: string;
  options: Option[];
  multiSelect: boolean;
};

/**
 * The answers to a card's questions, each question's text mapped to its answer, in the form of
 * AskUserQuestion's result: the labels picked, joined by `, `, or the words the user wrote.
 */
export type Answers = Record<string, string>;

/**
 * A card of questions: open while it has no `ended`; once ended, with the answers that reached
 * Claude Code, from the page or the terminal, or none where the question closed with no answer.
 */
export type Choice = { questions: Question[]; answers?: Answers; ended?: true };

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
    typeof value.multiSelect === "boolean"
  );
}

// Whether `value` is a list of one question or more, each in the form of Question with one option
// or more, as a card holds them.
function isQuestions(value: unknown): value is Question[] {
  return Array.isArray(value) && value.length > 0 && value.every(isQuestion);
}

/** Gives whether `value` is answers in the form of Answers: an object of text alone. */
export function isAnswers(value: unknown): value is Answers {
  return isObject(value) && Object.values(value).every((answer) => typeof answer === "string");
}

/**
 * Gives the questions of AskUserQuestion's input `value`, each with only what the card shows of
 * it, as Question holds it. Throws WrongMessage, naming what it accepts, where `value` isn't a list
 * of one question or more in that form, each with one option or more.
 */
export function questionsIn(value: unknown): Question[] {
  if (!isQuestions(value)) {
    throw new WrongMessage(
      'a question\'s "questions" must be a list of { "question": <text>, "header": <text>, "options": [{ "label": <text>, "description": <text> }, ...], "multiSelect": <true or false> }, each with one option or more',
    );
  }
  return value.map(({ question, header, options, multiSelect }) => ({
    question,
    header,
    options: options.map(({ label, description }) => ({ label, description })),
    multiSelect,
  }));
}

/**
 * Gives whether `value` is a card in the form of Choice: one question or more, as questionsIn takes
 * them, answers as isAnswers takes them or none, and `ended` true or none.
 */
export function isChoice(value: unknown): value is Choice {
  return (
    isObject(value) &&
    isQuestions(value.questions) &&
    (value.answers === undefined || isAnswers(value.answers)) &&
    (value.ended === undefined || value.ended === true)
  );
}
