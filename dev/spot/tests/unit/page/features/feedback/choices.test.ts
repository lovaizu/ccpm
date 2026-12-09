import { expect, test } from "bun:test";
import {
  answerOf,
  answersOf,
  NOTHING,
  optionOf,
  UNKNOWN,
  withOption,
  withUnknown,
  withWritten,
} from "../../../../../src/features/feedback/choices";
import type { Question } from "../../../../../src/state/feedback";

const COLOR: Question = {
  question: "Which color do you prefer?",
  header: "Color",
  options: [
    { label: "Red (Recommended)", description: "A warm, bold color." },
    { label: "Blue", description: "A cool, calm color." },
  ],
  multiSelect: false,
};
const FRUITS: Question = {
  question: "Which fruits do you like?",
  header: "Fruits",
  options: [
    { label: "Apple", description: "Crisp and sweet." },
    { label: "Pear", description: "Juicy and mild." },
    { label: "Plum", description: "Tart and rich." },
  ],
  multiSelect: true,
};
const UNKNOWN_WORDS = "I don't know";

test("Given the label of the option that Claude Code recommends, when the card shows it, then it shows the name without (Recommended), marked as recommended", () => {
  expect(optionOf("Red (Recommended)")).toEqual({ name: "Red", isRecommended: true });
});

test("Given the label of another option, when the card shows it, then it shows the label as it is, not recommended", () => {
  expect(optionOf("Blue")).toEqual({ name: "Blue", isRecommended: false });
});

test("Given a question that takes one option with an answer written, when the user picks an option, then that option alone is picked and the writing is cleared", () => {
  expect(withOption(COLOR, { labels: [], written: "Green", isUnknown: false }, "Blue")).toEqual({
    labels: ["Blue"],
    written: "",
    isUnknown: false,
  });
});

test("Given a question that takes one option with one picked, when the user picks another, then the other alone is picked", () => {
  expect(withOption(COLOR, { ...NOTHING, labels: ["Blue"] }, "Red (Recommended)")).toEqual({
    ...NOTHING,
    labels: ["Red (Recommended)"],
  });
});

test("Given a question that takes several, with one picked and an answer written, when the user picks another, then both are picked beside the writing", () => {
  expect(
    withOption(FRUITS, { labels: ["Plum"], written: "Fig", isUnknown: false }, "Apple"),
  ).toEqual({ labels: ["Plum", "Apple"], written: "Fig", isUnknown: false });
});

test("Given a question that takes several, with two picked, when the user presses a picked one, then it is taken out", () => {
  expect(withOption(FRUITS, { ...NOTHING, labels: ["Plum", "Apple"] }, "Plum")).toEqual({
    ...NOTHING,
    labels: ["Apple"],
  });
});

test("Given I don't know said, when the user picks an option, then I don't know is no longer said", () => {
  expect(withOption(FRUITS, UNKNOWN, "Pear")).toEqual({ ...NOTHING, labels: ["Pear"] });
});

test("Given a question that takes one option with one picked, when the user writes an answer, then the writing replaces the option", () => {
  expect(withWritten(COLOR, { ...NOTHING, labels: ["Blue"] }, "Green")).toEqual({
    ...NOTHING,
    written: "Green",
  });
});

test("Given a question that takes several with one picked and I don't know said, when the user writes an answer, then the writing goes beside the option and I don't know is no longer said", () => {
  expect(withWritten(FRUITS, { labels: ["Pear"], written: "", isUnknown: true }, "Fig")).toEqual({
    labels: ["Pear"],
    written: "Fig",
    isUnknown: false,
  });
});

test("Given a question that takes several with an option picked and an answer written, when the user ticks I don't know, then I don't know alone is said", () => {
  expect(withUnknown({ labels: ["Pear"], written: "Fig", isUnknown: false })).toEqual({
    labels: [],
    written: "",
    isUnknown: true,
  });
});

test("Given a question that takes several with I don't know said, when the user unticks it, then nothing is picked", () => {
  expect(withUnknown({ labels: [], written: "", isUnknown: true })).toEqual({
    labels: [],
    written: "",
    isUnknown: false,
  });
});

test("Given nothing picked, when the answer is made, then there is none", () => {
  expect(answerOf(COLOR, NOTHING, UNKNOWN_WORDS)).toBeUndefined();
});

test("Given an answer of spaces alone written, when the answer is made, then there is none", () => {
  expect(answerOf(COLOR, { ...NOTHING, written: "  " }, UNKNOWN_WORDS)).toBeUndefined();
});

test("Given the recommended option picked, when the answer is made, then it is the option's whole label, as the dialog gives it", () => {
  expect(answerOf(COLOR, { ...NOTHING, labels: ["Red (Recommended)"] }, UNKNOWN_WORDS)).toBe(
    "Red (Recommended)",
  );
});

test("Given an answer written with spaces at its ends, when the answer is made, then it is the writing without them", () => {
  expect(answerOf(COLOR, { ...NOTHING, written: " Green " }, UNKNOWN_WORDS)).toBe("Green");
});

test("Given two options picked out of order and an answer written, when the answer is made, then it is the options in the question's order, then the writing, joined by commas", () => {
  expect(
    answerOf(
      FRUITS,
      { labels: ["Plum", "Apple"], written: "Fig", isUnknown: false },
      UNKNOWN_WORDS,
    ),
  ).toBe("Apple, Plum, Fig");
});

test("Given I don't know said, when the answer is made, then it is the words of I don't know", () => {
  expect(answerOf(FRUITS, UNKNOWN, UNKNOWN_WORDS)).toBe("I don't know");
});

test("Given each question answered, when the card's answers are made, then each question's text maps to its answer", () => {
  expect(
    answersOf([COLOR, FRUITS], [{ ...NOTHING, labels: ["Blue"] }, UNKNOWN], UNKNOWN_WORDS),
  ).toEqual({ [COLOR.question]: "Blue", [FRUITS.question]: "I don't know" });
});

test("Given one question of two with nothing picked, when the card's answers are made, then there are none", () => {
  expect(
    answersOf([COLOR, FRUITS], [{ ...NOTHING, labels: ["Blue"] }, NOTHING], UNKNOWN_WORDS),
  ).toBeUndefined();
});

test("Given one question of two with no pick yet, when the card's answers are made, then there are none", () => {
  expect(answersOf([COLOR, FRUITS], [UNKNOWN], UNKNOWN_WORDS)).toBeUndefined();
});
