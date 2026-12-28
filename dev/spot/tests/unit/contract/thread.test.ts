import { expect, test } from "bun:test";
import { WrongMessage } from "../../../../../plugins/spot/contract/message";
import * as v from "../../../../../plugins/spot/packages/valibot.js";
import {
  KeptThread,
  LineRange,
  linesIn,
  onDiffIn,
  Thread,
  placeIn,
  placeParamsOf,
  threadOf,
  threadsOf,
} from "../../../../../plugins/spot/contract/thread";
import { thrown } from "../thrown";

const CELL = { column: 2, header: "Role", text: "Owner" };

test("Given lines 3 to 5, when they are read as lines, then they are lines", () => {
  expect(v.is(LineRange, { start: 3, end: 5 })).toBe(true);
});

test("Given one line with a cell on it, when it is read as lines, then it is lines", () => {
  expect(v.is(LineRange, { start: 4, end: 4, cell: CELL })).toBe(true);
});

test("Given lines with the path of a part of a JSON file on them, when they are read as lines, then they are lines", () => {
  expect(v.is(LineRange, { start: 5, end: 9, jsonPath: "values[2]" })).toBe(true);
});

test.each([
  ["empty", ""],
  ["no text", 2],
])(
  "Given a JSON path that is %s, when its lines are read as lines, then they are no lines",
  (_given, jsonPath) => {
    expect(v.is(LineRange, { start: 5, end: 9, jsonPath })).toBe(false);
  },
);

test("Given removed lines of the pull request's diff, on its old side, when they are read as lines, then they are lines", () => {
  expect(v.is(LineRange, { start: 3, end: 5, side: "old" })).toBe(true);
});

test("Given lines on a side of the diff other than old or new, when they are read as lines, then they are no lines", () => {
  expect(v.is(LineRange, { start: 3, end: 5, side: "both" })).toBe(false);
});

test("Given two lines with a cell, when they are read as lines, then they are no lines, as a cell lies on one line", () => {
  expect(v.is(LineRange, { start: 4, end: 5, cell: CELL })).toBe(false);
});

test("Given a cell whose column is 0, when its line is read as lines, then it is no lines", () => {
  expect(v.is(LineRange, { start: 4, end: 4, cell: { ...CELL, column: 0 } })).toBe(false);
});

test("Given a cell whose header is no text, when its line is read as lines, then it is no lines", () => {
  expect(v.is(LineRange, { start: 4, end: 4, cell: { ...CELL, header: 1 } })).toBe(false);
});

test("Given a cell whose text is no text, when its line is read as lines, then it is no lines", () => {
  expect(v.is(LineRange, { start: 4, end: 4, cell: { ...CELL, text: null } })).toBe(false);
});

test("Given a cell that is a list, when its line is read as lines, then it is no lines", () => {
  expect(v.is(LineRange, { start: 4, end: 4, cell: [] })).toBe(false);
});

test("Given lines with the text selected on them, when they are read as lines, then they are lines", () => {
  expect(v.is(LineRange, { start: 3, end: 5, text: "the words\nover lines" })).toBe(true);
});

test("Given lines with empty selected text, when they are read as lines, then they are no lines", () => {
  expect(v.is(LineRange, { start: 3, end: 5, text: "" })).toBe(false);
});

test("Given an end before the start, when they are read as lines, then they are no lines", () => {
  expect(v.is(LineRange, { start: 5, end: 4 })).toBe(false);
});

test("Given a start of 0, when it is read as lines, then it is no lines, as lines count from 1", () => {
  expect(v.is(LineRange, { start: 0, end: 4 })).toBe(false);
});

test("Given a start of 1.5, when it is read as lines, then it is no lines", () => {
  expect(v.is(LineRange, { start: 1.5, end: 4 })).toBe(false);
});

test("Given an end that is text, when it is read as lines, then it is no lines", () => {
  expect(v.is(LineRange, { start: 1, end: "4" })).toBe(false);
});

test("Given a list, when it is read as lines, then it is no lines", () => {
  expect(v.is(LineRange, [1, 2])).toBe(false);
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

test("Given lines and a JSON path, when linesIn reads them, then it gives the lines and the path", () => {
  expect(linesIn({ start: 5, end: 9, jsonPath: "values[2]", comment: "x" })).toEqual({
    start: 5,
    end: 9,
    jsonPath: "values[2]",
  });
});

const BOTH =
  'a comment\'s "start" and "end" must be line numbers, counted from 1, or both left out for the whole file';
const CELL_FORM =
  'a comment\'s "cell" must be { "column": <column, counted from 1>, "header": <text>, "text": <text> } on one line, "start" and "end" the same, or left out';

test("Given a start alone, when linesIn reads it, then it refuses, naming both as line numbers", () => {
  expect(thrown(() => linesIn({ start: 2 }))).toEqual({
    type: WrongMessage,
    message: `${BOTH}, not left out`,
  });
});

test("Given a cell alone, when linesIn reads it, then it refuses, naming both as line numbers", () => {
  expect(thrown(() => linesIn({ cell: CELL }))).toEqual({
    type: WrongMessage,
    message: `${BOTH}, not left out`,
  });
});

test("Given a JSON path alone, when linesIn reads it, then it refuses, naming both as line numbers", () => {
  expect(thrown(() => linesIn({ jsonPath: "values[2]" }))).toEqual({
    type: WrongMessage,
    message: `${BOTH}, not left out`,
  });
});

test("Given a JSON path that is empty, when linesIn reads it, then it refuses, naming the path's form", () => {
  expect(thrown(() => linesIn({ start: 5, end: 9, jsonPath: "" }))).toEqual({
    type: WrongMessage,
    message:
      'a comment\'s "jsonPath" must be the path in the JSON of the part of a JSON file that it\'s on, such as values[2], or left out, not ""',
  });
});

test("Given a side of the diff alone, when linesIn reads it, then it refuses, naming both as line numbers", () => {
  expect(thrown(() => linesIn({ side: "old" }))).toEqual({
    type: WrongMessage,
    message: `${BOTH}, not left out`,
  });
});

test("Given lines on a side of the diff other than old or new, when linesIn reads them, then it refuses, naming the sides", () => {
  expect(thrown(() => linesIn({ start: 2, end: 3, side: "left" }))).toEqual({
    type: WrongMessage,
    message: `a comment's "side" must be "old" for removed lines of the pull request's diff or "new" for its other lines, or left out for lines of a file, not "left"`,
  });
});

test("Given selected text alone, when linesIn reads it, then it refuses, naming both as line numbers", () => {
  expect(thrown(() => linesIn({ text: "words" }))).toEqual({
    type: WrongMessage,
    message: `${BOTH}, not left out`,
  });
});

const TEXT_FORM =
  'a comment\'s "text" must be the text that the user selected on its lines, not empty, or left out';

test("Given empty selected text, when linesIn reads it, then it refuses, naming the selected text", () => {
  expect(thrown(() => linesIn({ start: 2, end: 3, text: "" }))).toEqual({
    type: WrongMessage,
    message: `${TEXT_FORM}, not ""`,
  });
});

test("Given selected text that is a number, when linesIn reads it, then it refuses, naming the selected text", () => {
  expect(thrown(() => linesIn({ start: 2, end: 3, text: 4 }))).toEqual({
    type: WrongMessage,
    message: `${TEXT_FORM}, not 4`,
  });
});

test("Given a start that is no line number, when linesIn reads it, then it refuses, naming both as line numbers", () => {
  expect(thrown(() => linesIn({ start: 0, end: 2 }))).toEqual({
    type: WrongMessage,
    message: `${BOTH}, not 0`,
  });
});

test("Given an end before the start, when linesIn reads them, then it refuses, naming the order", () => {
  expect(thrown(() => linesIn({ start: 3, end: 2 }))).toEqual({
    type: WrongMessage,
    message: `a comment's "end" must be no line before its "start", not {"start":3,"end":2}`,
  });
});

test("Given a cell on two lines, when linesIn reads it, then it refuses, naming the cell's form", () => {
  expect(thrown(() => linesIn({ start: 2, end: 3, cell: CELL }))).toEqual({
    type: WrongMessage,
    message: `${CELL_FORM}, not {"start":2,"end":3,"cell":{"column":2,"header":"Role","text":"Owner"}}`,
  });
});

test("Given a cell that isn't one, when linesIn reads it, then it refuses, naming the cell's form", () => {
  expect(thrown(() => linesIn({ start: 2, end: 2, cell: { column: 1 } }))).toEqual({
    type: WrongMessage,
    message: `${CELL_FORM}, not left out at cell.header`,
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
    message: `a comment's "diff" must be true for a comment on the pull request's diff, or left out for one on a file as it stands, not "yes"`,
  });
});

const DIFF_AND_SIDE =
  'a comment on lines of the pull request\'s diff must have "diff" true and the "side" of its lines, and a comment on lines of a file neither';

test("US5. Given lines on a side of the diff with no diff, when onDiffIn reads them, then it refuses, naming both together", () => {
  expect(thrown(() => onDiffIn({}, { start: 1, end: 2, side: "new" }))).toEqual({
    type: WrongMessage,
    message: DIFF_AND_SIDE,
  });
});

test("US5. Given the diff and lines on no side, when onDiffIn reads them, then it refuses, naming both together", () => {
  expect(thrown(() => onDiffIn({ diff: true }, { start: 1, end: 2 }))).toEqual({
    type: WrongMessage,
    message: DIFF_AND_SIDE,
  });
});

const COLOR = {
  question: "Which color do you prefer?",
  header: "Color",
  options: [{ label: "Blue", description: "A cool, calm color." }],
  multiSelect: false,
  recommended: "Blue",
};

const THREAD = {
  id: "t1",
  path: "README.md",
  lines: { start: 1, end: 2 },
  exchanges: [
    {
      id: "t1",
      comment: "Why?",
      state: "done",
      messages: [
        { id: "m1", text: "Looking at the lines." },
        { id: "m2", questions: [COLOR] },
      ],
      permissions: [
        {
          request: "p1",
          tool: "Bash",
          input: { command: "touch made.txt" },
          after: 1,
          decision: "allow",
          ended: true,
        },
      ],
      failed: "spot: the subagent that worked on it failed.",
      stopped: true,
    },
  ],
};

test("Given a thread with every field of an exchange, when it is read as a thread, then it is a thread", () => {
  expect(v.is(Thread, THREAD)).toBe(true);
});

test("Given a thread on the whole file whose exchange holds only its id, its comment, and where it stands, when it is read as a thread, then it is a thread", () => {
  expect(
    v.is(Thread, { id: "t1", path: "a", exchanges: [{ id: "t1", comment: "", state: "waiting" }] }),
  ).toBe(true);
});

test("Given a thread with no exchanges, when it is read as a thread, then it is a thread", () => {
  expect(v.is(Thread, { id: "t1", path: "a", exchanges: [] })).toBe(true);
});

test("Given a thread whose id is empty, when it is read as a thread, then it is no thread", () => {
  expect(v.is(Thread, { ...THREAD, id: "" })).toBe(false);
});

test("Given a thread whose path is empty, when it is read as a thread, then it is no thread", () => {
  expect(v.is(Thread, { ...THREAD, path: "" })).toBe(false);
});

test("Given a question on no file, when it is read as a thread, then it is a thread", () => {
  expect(
    v.is(Thread, {
      id: "q1",
      exchanges: [{ id: "q1", comment: "Where to start?", state: "doing" }],
    }),
  ).toBe(true);
});

test("Given a thread with lines and no path, when it is read as a thread, then it is no thread, as lines lie in a file", () => {
  expect(v.is(Thread, { ...THREAD, path: undefined })).toBe(false);
});

test("Given a thread whose lines aren't lines, when it is read as a thread, then it is no thread", () => {
  expect(v.is(Thread, { ...THREAD, lines: { start: 2, end: 1 } })).toBe(false);
});

test("Given a thread on lines of the old side of the pull request's diff, when it is read as a thread, then it is a thread", () => {
  expect(v.is(Thread, { ...THREAD, diff: true, lines: { start: 1, end: 2, side: "old" } })).toBe(
    true,
  );
});

test("Given a thread on the pull request's diff of a whole file, when it is read as a thread, then it is a thread", () => {
  expect(v.is(Thread, { id: "t1", path: "a", diff: true, exchanges: [] })).toBe(true);
});

test("US5. Given a thread on lines of a side of the diff with no diff, when it is read as a thread, then it is no thread", () => {
  expect(v.is(Thread, { ...THREAD, lines: { start: 1, end: 2, side: "new" } })).toBe(false);
});

test("US5. Given a thread on the pull request's diff whose lines lie on no side, when it is read as a thread, then it is no thread", () => {
  expect(v.is(Thread, { ...THREAD, diff: true })).toBe(false);
});

test("Given a thread whose diff is false, when it is read as a thread, then it is no thread", () => {
  expect(v.is(Thread, { id: "t1", path: "a", diff: false, exchanges: [] })).toBe(false);
});

test("Given a question on no file that is on the pull request's diff, when it is read as a thread, then it is no thread, as a diff is of a file", () => {
  expect(v.is(Thread, { id: "q1", diff: true, exchanges: [] })).toBe(false);
});

test("Given a thread whose exchanges aren't a list, when it is read as a thread, then it is no thread", () => {
  expect(v.is(Thread, { ...THREAD, exchanges: {} })).toBe(false);
});

test("Given a list, when it is read as a thread, then it is no thread", () => {
  expect(v.is(Thread, [])).toBe(false);
});

const EXCHANGE = THREAD.exchanges[0];
const withExchange = (change: Record<string, unknown>) => ({
  ...THREAD,
  exchanges: [{ ...EXCHANGE, ...change }],
});

test("Given an exchange that is no object, when its thread is read as a thread, then it is no thread", () => {
  expect(v.is(Thread, { ...THREAD, exchanges: ["x"] })).toBe(false);
});

test("Given an exchange whose id is empty, when its thread is read as a thread, then it is no thread", () => {
  expect(v.is(Thread, withExchange({ id: "" }))).toBe(false);
});

test("Given an exchange whose comment is no text, when its thread is read as a thread, then it is no thread", () => {
  expect(v.is(Thread, withExchange({ comment: 1 }))).toBe(false);
});

test("Given an exchange whose state is no state, when its thread is read as a thread, then it is no thread", () => {
  expect(v.is(Thread, withExchange({ state: "running" }))).toBe(false);
});

test("Given a thread that spot 0.3.0 kept, its comment answered and its reply interrupted, when it is read as kept, then it is a thread whose comment is done with its answer as its message under its own id, and whose reply is done and stopped, each answer under its comment's id, so that the view still names what the user had seen", () => {
  const kept = {
    id: "t1",
    path: "a.md",
    exchanges: [
      {
        id: "t1",
        comment: "Why?",
        interim: "Looking.",
        handoff: "A subagent.",
        answer: "Because.",
      },
      { id: "r1", comment: "And?", choices: [{ questions: [COLOR] }], interrupted: true },
    ],
  };
  expect(v.safeParse(KeptThread, kept).output).toEqual({
    id: "t1",
    path: "a.md",
    exchanges: [
      { id: "t1", comment: "Why?", state: "done", messages: [{ id: "t1", text: "Because." }] },
      { id: "r1", comment: "And?", state: "done", stopped: true },
    ],
  });
});

test("Given a comment that spot 0.3.0 kept failed, when its thread is read as kept, then the comment is done and failed for the same reason", () => {
  const kept = withExchange({ state: undefined, messages: undefined, failed: "spot: it failed." });
  expect(v.safeParse(KeptThread, kept).output).toEqual({
    ...THREAD,
    exchanges: [{ id: "t1", comment: "Why?", state: "done", failed: "spot: it failed." }],
  });
});

test("Given a comment that spot 0.3.0 kept while its work went on, when its thread is read as kept, then it is being done, so that the server takes it as left by its last run", () => {
  const kept = {
    id: "t1",
    path: "a.md",
    exchanges: [{ id: "t1", comment: "Why?", progress: "running" }],
  };
  expect(v.safeParse(KeptThread, kept).output).toEqual({
    ...kept,
    exchanges: [{ id: "t1", comment: "Why?", state: "doing" }],
  });
});

test("Given an exchange whose failed is no text, when its thread is read as a thread, then it is no thread", () => {
  expect(v.is(Thread, withExchange({ failed: true }))).toBe(false);
});

test("Given an exchange whose stopped is false, when its thread is read as a thread, then it is no thread", () => {
  expect(v.is(Thread, withExchange({ stopped: false }))).toBe(false);
});

test("Given an exchange whose messages aren't a list, when its thread is read as a thread, then it is no thread", () => {
  expect(v.is(Thread, withExchange({ messages: {} }))).toBe(false);
});

test("Given a message that is no object, when its thread is read as a thread, then it is no thread", () => {
  expect(v.is(Thread, withExchange({ messages: ["Looking."] }))).toBe(false);
});

test("Given a message whose id is empty, when its thread is read as a thread, then it is no thread", () => {
  expect(v.is(Thread, withExchange({ messages: [{ id: "", text: "Looking." }] }))).toBe(false);
});

test("Given a message whose text is no text, when its thread is read as a thread, then it is no thread", () => {
  expect(v.is(Thread, withExchange({ messages: [{ id: "m1", text: 1 }] }))).toBe(false);
});

test("Given a message with both text and questions, when its thread is read as a thread, then it is no thread", () => {
  expect(
    v.is(Thread, withExchange({ messages: [{ id: "m1", text: "Which?", questions: [COLOR] }] })),
  ).toBe(false);
});

test("Given a card of no question, when its thread is read as a thread, then it is no thread", () => {
  expect(v.is(Thread, withExchange({ messages: [{ id: "m1", questions: [] }] }))).toBe(false);
});

test("Given an exchange whose permissions aren't a list, when its thread is read as a thread, then it is no thread", () => {
  expect(v.is(Thread, withExchange({ permissions: {} }))).toBe(false);
});

test("Given an exchange with a permission request of no tool, when its thread is read as a thread, then it is no thread", () => {
  expect(
    v.is(Thread, withExchange({ permissions: [{ request: "p1", tool: "", input: {}, after: 0 }] })),
  ).toBe(false);
});

test("Given a card of a permission request that came before any message, when its thread is read as a thread, then it is a thread", () => {
  expect(
    v.is(
      Thread,
      withExchange({ permissions: [{ request: "p1", tool: "Bash", input: {}, after: 0 }] }),
    ),
  ).toBe(true);
});

test("Given a card of a permission request with no count of the messages before it, when its thread is read as a thread, then it is no thread", () => {
  expect(
    v.is(Thread, withExchange({ permissions: [{ request: "p1", tool: "Bash", input: {} }] })),
  ).toBe(false);
});

test("Given a card of a permission request after -1 messages, when its thread is read as a thread, then it is no thread", () => {
  expect(
    v.is(
      Thread,
      withExchange({ permissions: [{ request: "p1", tool: "Bash", input: {}, after: -1 }] }),
    ),
  ).toBe(false);
});

test("Given a card of a permission request after 0.5 messages, when its thread is read as a thread, then it is no thread", () => {
  expect(
    v.is(
      Thread,
      withExchange({ permissions: [{ request: "p1", tool: "Bash", input: {}, after: 0.5 }] }),
    ),
  ).toBe(false);
});

test("Given the parameters of a comment on lines of the diff, when placeIn reads them, then it gives the file, the diff, and the lines", () => {
  expect(placeIn({ path: "a.md", diff: true, start: 1, end: 2, side: "new" })).toEqual({
    path: "a.md",
    diff: true,
    lines: { start: 1, end: 2, side: "new" },
  });
});

test("Given the parameters of a comment on no file, when placeIn reads them, then it gives no place", () => {
  expect(placeIn({ comment: "Why?" })).toEqual({});
});

test("Given a comment on the diff that names no file, when placeIn reads it, then it refuses, asking for the path", () => {
  expect(thrown(() => placeIn({ diff: true }))).toEqual({
    type: WrongMessage,
    message: 'a comment on the pull request\'s diff must name its file by its "path"',
  });
});

test("Given a thread on lines of the diff, when placeParamsOf reads its place, then it gives the lines' fields beside the file", () => {
  const lines = { start: 1, end: 1, side: "old" } as const;
  expect(placeParamsOf({ path: "a.md", diff: true, lines })).toEqual({
    path: "a.md",
    diff: true,
    ...lines,
  });
});

test("Given the threads of a review, when threadsOf reads them, then it gives them in order", () => {
  const threads = ["c1", "c2"].map((id) => ({
    id,
    exchanges: [{ id, comment: "Why?", state: "done" }],
  }));
  expect<unknown>(threadsOf(threads)).toEqual(threads);
});

test("Given no list, when threadsOf reads it, then it refuses, saying a list must come", () => {
  expect(thrown(() => threadsOf({}))).toEqual({
    type: WrongMessage,
    message: "threads must be a list of threads, not {}",
  });
});

test("Given a thread with no exchanges, when threadOf reads it, then it refuses it", () => {
  expect(() => threadOf({ id: "c1" })).toThrow(WrongMessage);
});
