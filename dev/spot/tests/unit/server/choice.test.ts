import { expect, test } from "bun:test";
import { isAnswers, isChoice, questionsIn } from "../../../../../plugins/spot/server/choice";
import { WrongMessage } from "../../../../../plugins/spot/server/message";
import { thrown } from "../thrown";

const COLOR = {
  question: "Which color do you prefer?",
  header: "Color",
  options: [
    { label: "Red (Recommended)", description: "A warm, bold color." },
    { label: "Blue", description: "A cool, calm color." },
  ],
  multiSelect: false,
};

const REFUSAL =
  'a question\'s "questions" must be a list of { "question": <text>, "header": <text>, "options": [{ "label": <text>, "description": <text> }, ...], "multiSelect": <true or false> }, each with one option or more';

test("Given AskUserQuestion's questions with a preview and metadata of their own, when questionsIn reads them, then it gives each question with its text, header, options' labels and descriptions, and multiSelect alone", () => {
  expect(
    questionsIn([
      {
        ...COLOR,
        options: [{ ...COLOR.options[0], preview: "red" }, COLOR.options[1]],
        metadata: { source: "x" },
      },
    ]),
  ).toEqual([COLOR]);
});

test("Given no question, when questionsIn reads them, then it refuses, naming the questions' form", () => {
  expect(thrown(() => questionsIn([]))).toEqual({ type: WrongMessage, message: REFUSAL });
});

test("Given questions that are no list, when questionsIn reads them, then it refuses, naming the questions' form", () => {
  expect(thrown(() => questionsIn("Which?"))).toEqual({ type: WrongMessage, message: REFUSAL });
});

test("Given a question with no option, when questionsIn reads it, then it refuses, naming the questions' form", () => {
  expect(thrown(() => questionsIn([{ ...COLOR, options: [] }]))).toEqual({
    type: WrongMessage,
    message: REFUSAL,
  });
});

test("Given an option with an empty label, when questionsIn reads its question, then it refuses, naming the questions' form", () => {
  expect(
    thrown(() => questionsIn([{ ...COLOR, options: [{ label: "", description: "" }] }])),
  ).toEqual({ type: WrongMessage, message: REFUSAL });
});

test("Given a question whose multiSelect is text, when questionsIn reads it, then it refuses, naming the questions' form", () => {
  expect(thrown(() => questionsIn([{ ...COLOR, multiSelect: "no" }]))).toEqual({
    type: WrongMessage,
    message: REFUSAL,
  });
});

test("Given a question whose header is no text, when questionsIn reads it, then it refuses, naming the questions' form", () => {
  expect(thrown(() => questionsIn([{ ...COLOR, header: 1 }]))).toEqual({
    type: WrongMessage,
    message: REFUSAL,
  });
});

test("Given an object of text, when isAnswers reads it, then they are answers", () => {
  expect(isAnswers({ "Which color do you prefer?": "Blue" })).toBe(true);
});

test("Given an object with a number in it, when isAnswers reads it, then they are no answers", () => {
  expect(isAnswers({ "Which color do you prefer?": 1 })).toBe(false);
});

test("Given an open card, when isChoice reads it, then it is a card", () => {
  expect(isChoice({ questions: [COLOR] })).toBe(true);
});

test("Given a card ended with answers, when isChoice reads it, then it is a card", () => {
  expect(isChoice({ questions: [COLOR], answers: { [COLOR.question]: "Blue" }, ended: true })).toBe(
    true,
  );
});

test("Given a card with no question, when isChoice reads it, then it is no card", () => {
  expect(isChoice({ questions: [] })).toBe(false);
});

test("Given a card whose questions are no list, when isChoice reads it, then it is no card", () => {
  expect(isChoice({ questions: COLOR })).toBe(false);
});

test("Given a card whose question has no options, when isChoice reads it, then it is no card", () => {
  expect(isChoice({ questions: [{ ...COLOR, options: undefined }] })).toBe(false);
});

test("Given a card whose answers aren't text, when isChoice reads it, then it is no card", () => {
  expect(isChoice({ questions: [COLOR], answers: { [COLOR.question]: ["Blue"] } })).toBe(false);
});

test("Given a card whose ended is false, when isChoice reads it, then it is no card", () => {
  expect(isChoice({ questions: [COLOR], ended: false })).toBe(false);
});

test("Given a list, when isChoice reads it, then it is no card", () => {
  expect(isChoice([COLOR])).toBe(false);
});
