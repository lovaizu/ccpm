import { expect, test } from "bun:test";
import { saidOf } from "../../../../../plugins/spot/hooks/said";
import { WrongMessage } from "../../../../../plugins/spot/contract/message";
import { thrown } from "../thrown";

const NEITHER =
  'the thread takes one of "text", your words, or "questions", a card for the user to pick from';
const QUESTION = {
  question: "Which name?",
  header: "Name",
  options: [
    { label: "sum", description: "As the README says." },
    { label: "add", description: "As the code says." },
  ],
  multiSelect: false,
  recommended: "sum",
};

test("Given words with spaces at either end, when the tool's input is read, then it gives the words without them", () => {
  expect(saidOf({ text: " I'll fix line 3. " })).toEqual({ text: "I'll fix line 3." });
});

test("Given a card of a question with the option recommended, when the tool's input is read, then it gives the card", () => {
  expect(saidOf({ questions: [QUESTION] })).toEqual({ questions: [QUESTION] });
});

test("Given a card whose recommended option is none of its options, when the tool's input is read, then it refuses, naming the card's form", () => {
  expect(thrown(() => saidOf({ questions: [{ ...QUESTION, recommended: "plus" }] }))).toEqual({
    type: WrongMessage,
    message:
      'a card\'s "questions" must be a list of { "question": <text>, "header": <text>, "options": [{ "label": <text>, "description": <text> }, ...], "multiSelect": <true or false>, "recommended": <the label of one of its options> }, each with one option or more, not {"question":"Which name?","header":"Name","options":[{"label":"sum","description":"As the README say… at 0',
  });
});

test("Given words and a card at once, when the tool's input is read, then it refuses, naming the two forms", () => {
  expect(thrown(() => saidOf({ text: "Pick one.", questions: [QUESTION] }))).toEqual({
    type: WrongMessage,
    message: `${NEITHER}, not [{"question":"Which name?","header":"Name","options":[{"label":"sum","description":"As the README sa… at questions`,
  });
});

test("Given neither words nor a card, when the tool's input is read, then it refuses, naming the two forms", () => {
  expect(thrown(() => saidOf({}))).toEqual({
    type: WrongMessage,
    message: `${NEITHER}, not left out at text`,
  });
});

test("Given words of spaces alone, when the tool's input is read, then it refuses, naming the two forms", () => {
  expect(thrown(() => saidOf({ text: "  " }))).toEqual({
    type: WrongMessage,
    message: `${NEITHER}, not "  " at text`,
  });
});

test("Given words that are no text, when the tool's input is read, then it refuses, naming the two forms", () => {
  expect(thrown(() => saidOf({ text: 3 }))).toEqual({
    type: WrongMessage,
    message: `${NEITHER}, not 3 at text`,
  });
});
