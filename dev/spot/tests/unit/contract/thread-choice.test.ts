import { expect, test } from "bun:test";
import { questionsIn, SAID_SCHEMA } from "../../../../../plugins/spot/contract/thread";
import { WrongMessage } from "../../../../../plugins/spot/contract/message";
import { thrown } from "../thrown";

const COLOR = {
  question: "Which color do you prefer?",
  header: "Color",
  options: [
    { label: "Red", description: "A warm, bold color." },
    { label: "Blue", description: "A cool, calm color." },
  ],
  multiSelect: false,
  recommended: "Red",
};

const REFUSAL =
  'a card\'s "questions" must be a list of { "question": <text>, "header": <text>, "options": [{ "label": <text>, "description": <text> }, ...], "multiSelect": <true or false>, "recommended": <the label of one of its options> }, each with one option or more';

test("Given questions with a preview and metadata of their own, when questionsIn reads them, then it gives each question with its text, header, options' labels and descriptions, multiSelect, and the option recommended alone", () => {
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
  expect(thrown(() => questionsIn([]))).toEqual({
    type: WrongMessage,
    message: `${REFUSAL}, not []`,
  });
});

test("Given questions that are no list, when questionsIn reads them, then it refuses, naming the questions' form", () => {
  expect(thrown(() => questionsIn("Which?"))).toEqual({
    type: WrongMessage,
    message: `${REFUSAL}, not "Which?"`,
  });
});

test("Given a question with no option, when questionsIn reads it, then it refuses, naming the questions' form", () => {
  expect(thrown(() => questionsIn([{ ...COLOR, options: [] }]))).toEqual({
    type: WrongMessage,
    message: `${REFUSAL}, not [] at 0.options`,
  });
});

test("Given an option with an empty label, when questionsIn reads its question, then it refuses, naming the questions' form", () => {
  expect(
    thrown(() => questionsIn([{ ...COLOR, options: [{ label: "", description: "" }] }])),
  ).toEqual({ type: WrongMessage, message: `${REFUSAL}, not "" at 0.options.0.label` });
});

test("Given a question whose multiSelect is text, when questionsIn reads it, then it refuses, naming the questions' form", () => {
  expect(thrown(() => questionsIn([{ ...COLOR, multiSelect: "no" }]))).toEqual({
    type: WrongMessage,
    message: `${REFUSAL}, not "no" at 0.multiSelect`,
  });
});

test("Given a question whose header is no text, when questionsIn reads it, then it refuses, naming the questions' form", () => {
  expect(thrown(() => questionsIn([{ ...COLOR, header: 1 }]))).toEqual({
    type: WrongMessage,
    message: `${REFUSAL}, not 1 at 0.header`,
  });
});

test("Given a question that recommends no option, when questionsIn reads it, then it refuses, naming the questions' form", () => {
  const { recommended: _none, ...unrecommended } = COLOR;
  expect(thrown(() => questionsIn([unrecommended]))).toEqual({
    type: WrongMessage,
    message: `${REFUSAL}, not left out at 0.recommended`,
  });
});

test("Given a question that recommends a label that none of its options has, when questionsIn reads it, then it refuses, naming the questions' form", () => {
  expect(thrown(() => questionsIn([{ ...COLOR, recommended: "Green" }]))).toEqual({
    type: WrongMessage,
    message: `${REFUSAL}, not {"question":"Which color do you prefer?","header":"Color","options":[{"label":"Red","description":"A… at 0`,
  });
});

test("Given a question alone, not in a list, when questionsIn reads it, then it refuses, naming the questions' form", () => {
  expect(thrown(() => questionsIn(COLOR))).toEqual({
    type: WrongMessage,
    message: `${REFUSAL}, not {"question":"Which color do you prefer?","header":"Color","options":[{"label":"Red","description":"A…`,
  });
});

test("US3. Given a card with every field that the thread tool's schema asks for, when questionsIn reads it, then it keeps those fields and no other", () => {
  const card = SAID_SCHEMA.properties.questions.items;
  const kept = questionsIn([COLOR])[0];
  expect([
    Object.keys(kept ?? {}).toSorted(),
    Object.keys(kept?.options[0] ?? {}).toSorted(),
  ]).toEqual([card.required.toSorted(), card.properties.options.items.required.toSorted()]);
});
