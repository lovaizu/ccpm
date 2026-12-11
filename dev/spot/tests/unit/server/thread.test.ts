import { expect, test } from "bun:test";
import { WrongMessage } from "../../../../../plugins/spot/server/message";
import { isLines, isThread, linesIn, onDiffIn } from "../../../../../plugins/spot/server/thread";
import { thrown } from "../thrown";

const CELL = { column: 2, header: "Role", text: "Owner" };

test("Given lines 3 to 5, when isLines reads them, then they are lines", () => {
  expect(isLines({ start: 3, end: 5 })).toBe(true);
});

test("Given one line with a cell on it, when isLines reads it, then it is lines", () => {
  expect(isLines({ start: 4, end: 4, cell: CELL })).toBe(true);
});

test("Given removed lines of the pull request's diff, on its old side, when isLines reads them, then they are lines", () => {
  expect(isLines({ start: 3, end: 5, side: "old" })).toBe(true);
});

test("Given lines on a side of the diff other than old or new, when isLines reads them, then they are no lines", () => {
  expect(isLines({ start: 3, end: 5, side: "both" })).toBe(false);
});

test("Given two lines with a cell, when isLines reads them, then they are no lines, as a cell lies on one line", () => {
  expect(isLines({ start: 4, end: 5, cell: CELL })).toBe(false);
});

test("Given a cell whose column is 0, when isLines reads its line, then it is no lines", () => {
  expect(isLines({ start: 4, end: 4, cell: { ...CELL, column: 0 } })).toBe(false);
});

test("Given a cell whose header is no text, when isLines reads its line, then it is no lines", () => {
  expect(isLines({ start: 4, end: 4, cell: { ...CELL, header: 1 } })).toBe(false);
});

test("Given a cell whose text is no text, when isLines reads its line, then it is no lines", () => {
  expect(isLines({ start: 4, end: 4, cell: { ...CELL, text: null } })).toBe(false);
});

test("Given a cell that is a list, when isLines reads its line, then it is no lines", () => {
  expect(isLines({ start: 4, end: 4, cell: [] })).toBe(false);
});

test("Given lines with the text selected on them, when isLines reads them, then they are lines", () => {
  expect(isLines({ start: 3, end: 5, text: "the words\nover lines" })).toBe(true);
});

test("Given lines with empty selected text, when isLines reads them, then they are no lines", () => {
  expect(isLines({ start: 3, end: 5, text: "" })).toBe(false);
});

test("Given an end before the start, when isLines reads them, then they are no lines", () => {
  expect(isLines({ start: 5, end: 4 })).toBe(false);
});

test("Given a start of 0, when isLines reads it, then it is no lines, as lines count from 1", () => {
  expect(isLines({ start: 0, end: 4 })).toBe(false);
});

test("Given a start of 1.5, when isLines reads it, then it is no lines", () => {
  expect(isLines({ start: 1.5, end: 4 })).toBe(false);
});

test("Given an end that is text, when isLines reads it, then it is no lines", () => {
  expect(isLines({ start: 1, end: "4" })).toBe(false);
});

test("Given a list, when isLines reads it, then it is no lines", () => {
  expect(isLines([1, 2])).toBe(false);
});

test("Given no start, no end and no cell, when linesIn reads them, then they name the whole file", () => {
  expect(linesIn({ comment: "x" })).toBeUndefined();
});

test("Given a start and an end, when linesIn reads them, then it gives those lines alone", () => {
  expect(linesIn({ start: 2, end: 3, comment: "x" })).toEqual({ start: 2, end: 3 });
});

test("Given one line and a cell with more fields, when linesIn reads them, then it gives the line and the cell's three fields alone", () => {
  expect(linesIn({ start: 2, end: 2, cell: { ...CELL, extra: true } })).toEqual({
    start: 2,
    end: 2,
    cell: CELL,
  });
});

test("Given a start, an end and the new side of the pull request's diff, when linesIn reads them, then it gives those lines on that side", () => {
  expect(linesIn({ start: 2, end: 3, side: "new", comment: "x" })).toEqual({
    start: 2,
    end: 3,
    side: "new",
  });
});

test("Given a start, an end, and the text selected on them, when linesIn reads them, then it gives those lines with that text", () => {
  expect(linesIn({ start: 2, end: 3, text: "the words\nover lines", comment: "x" })).toEqual({
    start: 2,
    end: 3,
    text: "the words\nover lines",
  });
});

test("Given one line, a cell, and the text selected in it, when linesIn reads them, then it gives the line, the cell, and the text", () => {
  expect(linesIn({ start: 2, end: 2, cell: CELL, text: "Own" })).toEqual({
    start: 2,
    end: 2,
    cell: CELL,
    text: "Own",
  });
});

const BOTH =
  'a comment\'s "start" and "end" must be line numbers, counted from 1, or both left out for the whole file';
const CELL_FORM =
  'a comment\'s "cell" must be { "column": <column, counted from 1>, "header": <text>, "text": <text> } on one line, "start" and "end" the same, or left out';

test("Given a start alone, when linesIn reads it, then it refuses, naming both as line numbers", () => {
  expect(thrown(() => linesIn({ start: 2 }))).toEqual({ type: WrongMessage, message: BOTH });
});

test("Given a cell alone, when linesIn reads it, then it refuses, naming both as line numbers", () => {
  expect(thrown(() => linesIn({ cell: CELL }))).toEqual({ type: WrongMessage, message: BOTH });
});

test("Given a side of the diff alone, when linesIn reads it, then it refuses, naming both as line numbers", () => {
  expect(thrown(() => linesIn({ side: "old" }))).toEqual({ type: WrongMessage, message: BOTH });
});

test("Given lines on a side of the diff other than old or new, when linesIn reads them, then it refuses, naming the sides", () => {
  expect(thrown(() => linesIn({ start: 2, end: 3, side: "left" }))).toEqual({
    type: WrongMessage,
    message:
      'a comment\'s "side" must be "old" for removed lines of the pull request\'s diff or "new" for its other lines, or left out for lines of a file',
  });
});

test("Given selected text alone, when linesIn reads it, then it refuses, naming both as line numbers", () => {
  expect(thrown(() => linesIn({ text: "words" }))).toEqual({ type: WrongMessage, message: BOTH });
});

const TEXT_FORM =
  'a comment\'s "text" must be the text that the user selected on its lines, not empty, or left out';

test("Given empty selected text, when linesIn reads it, then it refuses, naming the selected text", () => {
  expect(thrown(() => linesIn({ start: 2, end: 3, text: "" }))).toEqual({
    type: WrongMessage,
    message: TEXT_FORM,
  });
});

test("Given selected text that is a number, when linesIn reads it, then it refuses, naming the selected text", () => {
  expect(thrown(() => linesIn({ start: 2, end: 3, text: 4 }))).toEqual({
    type: WrongMessage,
    message: TEXT_FORM,
  });
});

test("Given a start that is no line number, when linesIn reads it, then it refuses, naming both as line numbers", () => {
  expect(thrown(() => linesIn({ start: 0, end: 2 }))).toEqual({
    type: WrongMessage,
    message: BOTH,
  });
});

test("Given an end before the start, when linesIn reads them, then it refuses, naming the order", () => {
  expect(thrown(() => linesIn({ start: 3, end: 2 }))).toEqual({
    type: WrongMessage,
    message: 'a comment\'s "end" must be no line before its "start"',
  });
});

test("Given a cell on two lines, when linesIn reads it, then it refuses, naming the cell's form", () => {
  expect(thrown(() => linesIn({ start: 2, end: 3, cell: CELL }))).toEqual({
    type: WrongMessage,
    message: CELL_FORM,
  });
});

test("Given a cell that isn't one, when linesIn reads it, then it refuses, naming the cell's form", () => {
  expect(thrown(() => linesIn({ start: 2, end: 2, cell: { column: 1 } }))).toEqual({
    type: WrongMessage,
    message: CELL_FORM,
  });
});

test("Given lines on no side and no diff, when onDiffIn reads them, then the comment is on the file as it stands", () => {
  expect(onDiffIn({ start: 1, end: 2 }, { start: 1, end: 2 })).toBe(false);
});

test("Given the diff and lines on its old side, when onDiffIn reads them, then the comment is on the pull request's diff", () => {
  expect(onDiffIn({ diff: true }, { start: 1, end: 2, side: "old" })).toBe(true);
});

test("Given the diff and no lines, when onDiffIn reads it, then the comment is on the pull request's diff of the whole file", () => {
  expect(onDiffIn({ diff: true }, undefined)).toBe(true);
});

test("Given a diff that is text, when onDiffIn reads it, then it refuses, naming true or left out", () => {
  expect(thrown(() => onDiffIn({ diff: "yes" }, undefined))).toEqual({
    type: WrongMessage,
    message:
      "a comment's \"diff\" must be true for a comment on the pull request's diff, or left out for one on a file as it stands",
  });
});

const DIFF_AND_SIDE =
  'a comment on lines of the pull request\'s diff must have "diff" true and the "side" of its lines, and a comment on lines of a file neither';

test("Given lines on a side of the diff with no diff, when onDiffIn reads them, then it refuses, naming both together", () => {
  expect(thrown(() => onDiffIn({}, { start: 1, end: 2, side: "new" }))).toEqual({
    type: WrongMessage,
    message: DIFF_AND_SIDE,
  });
});

test("Given the diff and lines on no side, when onDiffIn reads them, then it refuses, naming both together", () => {
  expect(thrown(() => onDiffIn({ diff: true }, { start: 1, end: 2 }))).toEqual({
    type: WrongMessage,
    message: DIFF_AND_SIDE,
  });
});

const THREAD = {
  id: "t1",
  path: "README.md",
  lines: { start: 1, end: 2 },
  exchanges: [
    {
      id: "t1",
      comment: "Why?",
      progress: "waiting",
      said: [{ text: "Taken on." }, { text: "Done but the push.", at: { after: "r1", nth: 1 } }],
      handoff: "Handed on.",
      handoffAt: { after: "r1", nth: 2 },
      choices: [
        {
          questions: [
            {
              question: "Which color do you prefer?",
              header: "Color",
              options: [{ label: "Blue", description: "A cool, calm color." }],
              multiSelect: false,
            },
          ],
          ended: true,
        },
      ],
      permissions: [
        {
          request: "p1",
          tool: "Bash",
          input: { command: "touch made.txt" },
          decision: "allow",
          ended: true,
        },
      ],
      answer: "Because.",
      interrupted: true,
      failed: "spot: the subagent that worked on it failed.",
      endingAt: { after: "r1", nth: 3 },
    },
  ],
};

test("Given a thread with every field of an exchange, when isThread reads it, then it is a thread", () => {
  expect(isThread(THREAD)).toBe(true);
});

test("Given a thread on the whole file whose exchange holds only its id and comment, when isThread reads it, then it is a thread", () => {
  expect(isThread({ id: "t1", path: "a", exchanges: [{ id: "t1", comment: "" }] })).toBe(true);
});

test("Given a thread with no exchanges, when isThread reads it, then it is a thread", () => {
  expect(isThread({ id: "t1", path: "a", exchanges: [] })).toBe(true);
});

test("Given a thread whose id is empty, when isThread reads it, then it is no thread", () => {
  expect(isThread({ ...THREAD, id: "" })).toBe(false);
});

test("Given a thread whose path is empty, when isThread reads it, then it is no thread", () => {
  expect(isThread({ ...THREAD, path: "" })).toBe(false);
});

test("Given a question on no file, when isThread reads it, then it is a thread", () => {
  expect(isThread({ id: "q1", exchanges: [{ id: "q1", comment: "Where to start?" }] })).toBe(true);
});

test("Given a thread with lines and no path, when isThread reads it, then it is no thread, as lines lie in a file", () => {
  expect(isThread({ ...THREAD, path: undefined })).toBe(false);
});

test("Given a thread whose lines aren't lines, when isThread reads it, then it is no thread", () => {
  expect(isThread({ ...THREAD, lines: { start: 2, end: 1 } })).toBe(false);
});

test("Given a thread on lines of the old side of the pull request's diff, when isThread reads it, then it is a thread", () => {
  expect(isThread({ ...THREAD, diff: true, lines: { start: 1, end: 2, side: "old" } })).toBe(true);
});

test("Given a thread on the pull request's diff of a whole file, when isThread reads it, then it is a thread", () => {
  expect(isThread({ id: "t1", path: "a", diff: true, exchanges: [] })).toBe(true);
});

test("Given a thread on lines of a side of the diff with no diff, when isThread reads it, then it is no thread", () => {
  expect(isThread({ ...THREAD, lines: { start: 1, end: 2, side: "new" } })).toBe(false);
});

test("Given a thread on the pull request's diff whose lines lie on no side, when isThread reads it, then it is no thread", () => {
  expect(isThread({ ...THREAD, diff: true })).toBe(false);
});

test("Given a thread whose diff is false, when isThread reads it, then it is no thread", () => {
  expect(isThread({ id: "t1", path: "a", diff: false, exchanges: [] })).toBe(false);
});

test("Given a question on no file that is on the pull request's diff, when isThread reads it, then it is no thread, as a diff is of a file", () => {
  expect(isThread({ id: "q1", diff: true, exchanges: [] })).toBe(false);
});

test("Given a thread whose exchanges aren't a list, when isThread reads it, then it is no thread", () => {
  expect(isThread({ ...THREAD, exchanges: {} })).toBe(false);
});

test("Given a list, when isThread reads it, then it is no thread", () => {
  expect(isThread([])).toBe(false);
});

const EXCHANGE = THREAD.exchanges[0];
const withExchange = (change: Record<string, unknown>) => ({
  ...THREAD,
  exchanges: [{ ...EXCHANGE, ...change }],
});

test("Given an exchange that is no object, when isThread reads its thread, then it is no thread", () => {
  expect(isThread({ ...THREAD, exchanges: ["x"] })).toBe(false);
});

test("Given an exchange whose id is empty, when isThread reads its thread, then it is no thread", () => {
  expect(isThread(withExchange({ id: "" }))).toBe(false);
});

test("Given an exchange whose comment is no text, when isThread reads its thread, then it is no thread", () => {
  expect(isThread(withExchange({ comment: 1 }))).toBe(false);
});

test("Given an exchange whose progress is no step, when isThread reads its thread, then it is no thread", () => {
  expect(isThread(withExchange({ progress: "done" }))).toBe(false);
});

test("Given an exchange whose handoff is no text, when isThread reads its thread, then it is no thread", () => {
  expect(isThread(withExchange({ handoff: 1 }))).toBe(false);
});

test("Given an exchange whose texts said before aren't a list, when isThread reads its thread, then it is no thread", () => {
  expect(isThread(withExchange({ said: "Handed on." }))).toBe(false);
});

test("Given an exchange with a text said before that is no text, when isThread reads its thread, then it is no thread", () => {
  expect(isThread(withExchange({ said: [{ text: 1 }] }))).toBe(false);
});

test("Given an exchange with a text said before whose place counts from 0, when isThread reads its thread, then it is no thread", () => {
  expect(
    isThread(withExchange({ said: [{ text: "Handed on.", at: { after: "r1", nth: 0 } }] })),
  ).toBe(false);
});

test("Given an exchange whose handoff's place names no comment or reply, when isThread reads its thread, then it is no thread", () => {
  expect(isThread(withExchange({ handoffAt: { after: "", nth: 1 } }))).toBe(false);
});

test("Given an exchange whose ending's place counts from 0, when isThread reads its thread, then it is no thread", () => {
  expect(isThread(withExchange({ endingAt: { after: "r1", nth: 0 } }))).toBe(false);
});

test("Given an exchange whose ending's place is no object, when isThread reads its thread, then it is no thread", () => {
  expect(isThread(withExchange({ endingAt: "r1" }))).toBe(false);
});

test("Given an exchange whose answer is no text, when isThread reads its thread, then it is no thread", () => {
  expect(isThread(withExchange({ answer: 1 }))).toBe(false);
});

test("Given an exchange whose failed is no text, when isThread reads its thread, then it is no thread", () => {
  expect(isThread(withExchange({ failed: true }))).toBe(false);
});

test("Given an exchange whose interrupted is false, when isThread reads its thread, then it is no thread", () => {
  expect(isThread(withExchange({ interrupted: false }))).toBe(false);
});

test("Given an exchange whose choices aren't a list, when isThread reads its thread, then it is no thread", () => {
  expect(isThread(withExchange({ choices: {} }))).toBe(false);
});

test("Given an exchange with a card of no question, when isThread reads its thread, then it is no thread", () => {
  expect(isThread(withExchange({ choices: [{ questions: [] }] }))).toBe(false);
});

test("Given an exchange whose permissions aren't a list, when isThread reads its thread, then it is no thread", () => {
  expect(isThread(withExchange({ permissions: {} }))).toBe(false);
});

test("Given an exchange with a permission request of no tool, when isThread reads its thread, then it is no thread", () => {
  expect(isThread(withExchange({ permissions: [{ request: "p1", tool: "", input: {} }] }))).toBe(
    false,
  );
});
