import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  messageTold,
  reviewTold,
  saidOf,
  talkOf as talkOfThreads,
  withNews,
  withReview,
  workOf,
  type Asked,
} from "../../../../../../plugins/spot/hooks/domain/prompts";
import type {
  CommentParams,
  PlacedReplyParams,
} from "../../../../../../plugins/spot/contract/commands";
import { WrongMessage } from "../../../../../../plugins/spot/contract/message";
import type { Thread } from "../../../../../../plugins/spot/contract/thread";
import { thrown } from "../../thrown";

const ID = "16327cd5-aec0-48d6-8720-7627ac96265f";

function commented(params: CommentParams): Asked {
  return workOf({ id: ID, command: "comment", params });
}

function replied(params: PlacedReplyParams): Asked {
  return workOf({ id: ID, command: "reply", params });
}

test("Given a comment on one line, when its work is made, then its prompt names the file and the line, then the comment, under its id, its thread's, its file, and where it lies, and the main loop is told the same words", () => {
  const prompt = "A comment from spot's page on README.md, line 3:\n\nWhy does this line say 41?";
  expect(
    commented({
      path: "README.md",
      start: 3,
      end: 3,
      comment: "Why does this line say 41?",
    }),
  ).toEqual({
    id: ID,
    thread: ID,
    path: "README.md",
    where: "README.md, line 3",
    prompt,
    told: prompt,
  });
});

function promptOf(params: CommentParams): unknown {
  const work = commented(params);
  return "prompt" in work ? work.prompt : undefined;
}

test("Given a comment on removed lines of the pull request's diff, when its prompt is made, then it names the file, the lines on the old side, and that they're of the pull request's diff, so that Claude Code counts them in that version and takes the fix to the pull request", () => {
  expect(
    promptOf({ path: "a.ts", diff: true, start: 3, end: 4, side: "old", comment: "Why?" }),
  ).toBe(
    "A comment from spot's page on a.ts, lines 3-4 of the old side of the pull request's diff:\n\nWhy?",
  );
});

test("Given a comment on an added line of the pull request's diff, when its prompt is made, then it names the line on the new side, and that it's of the pull request's diff", () => {
  expect(
    promptOf({ path: "a.ts", diff: true, start: 7, end: 7, side: "new", comment: "Yes" }),
  ).toBe(
    "A comment from spot's page on a.ts, line 7 of the new side of the pull request's diff:\n\nYes",
  );
});

test("Given a comment on a whole file of the pull request's diff, when its prompt is made, then it names the file and that it's in the pull request's diff", () => {
  expect(promptOf({ path: "a.ts", diff: true, comment: "Split it." })).toBe(
    "A comment from spot's page on a.ts in the pull request's diff:\n\nSplit it.",
  );
});

test("Given a comment on the whole file, when its prompt is made, then it names the file alone", () => {
  expect(promptOf({ path: "calc.py", comment: "Docs?" })).toBe(
    "A comment from spot's page on calc.py:\n\nDocs?",
  );
});

test("Given a comment on a cell whose header has text, when its prompt is made, then it names the cell by its column's header and its text, as JSON quotes them, so that Claude Code finds that very cell on the line", () => {
  const cell = { column: 2, header: 'Ro"le', text: "Owner" };
  expect(promptOf({ path: "a.md", start: 4, end: 4, cell, comment: "Who?" })).toBe(
    'A comment from spot\'s page on a.md, line 4, the cell in the column "Ro\\"le" that reads "Owner":\n\nWho?',
  );
});

test("Given a comment on a part of a JSON file, when its prompt is made, then it names the lines, then the value at its path in the JSON", () => {
  expect(
    promptOf({ path: "a.json", start: 5, end: 9, jsonPath: "values[2]", comment: "Drop it?" }),
  ).toBe(
    "A comment from spot's page on a.json, lines 5-9, the value at the JSON path values[2]:\n\nDrop it?",
  );
});

test("Given a comment on an empty cell whose header is empty, when its prompt is made, then it names the empty cell by its column's number", () => {
  const cell = { column: 3, header: "", text: "" };
  expect(promptOf({ path: "a.md", start: 4, end: 4, cell, comment: "Fill?" })).toBe(
    "A comment from spot's page on a.md, line 4, the empty cell in column 3:\n\nFill?",
  );
});

test("Given a comment on lines with the text selected on them, when its prompt is made, then its first line names the file and the lines, then the selected text, then the comment", () => {
  expect(
    promptOf({ path: "a.md", start: 3, end: 4, text: "the words\nover lines", comment: "Why?" }),
  ).toBe(
    "A comment from spot's page on a.md, lines 3-4:\n\nThe text that the user selected on them:\n\n<selected>\nthe words\nover lines\n</selected>\n\nWhy?",
  );
});

test("Given a comment on a line with the lines that the user saw around it, when its prompt is made, then its first line names the file and the line, then those lines, then the comment, which find the part once a fix has moved it", () => {
  expect(
    promptOf({ path: "a.md", start: 2, end: 2, seen: "1\tone\n2\ttwo", comment: "Why?" }),
  ).toBe(
    "A comment from spot's page on a.md, line 2:\n\nThe file around there as the user saw it, each line after its number:\n\n<seen>\n1\tone\n2\ttwo\n</seen>\n\nWhy?",
  );
});

test("US9. Given a comment on no file, when its work is made, then its prompt names no file, and it has no file", () => {
  expect(commented({ comment: "Where to start?" })).toEqual({
    id: ID,
    thread: ID,
    prompt: "A comment from spot's page:\n\nWhere to start?",
    told: "A comment from spot's page:\n\nWhere to start?",
  });
});

test("Given a reply on lines of a file, when its work is made, then it carries the user's words alone, under its id, its thread's, its file, and where it lies, and the main loop is told them with the thread's place", () => {
  expect(
    replied({
      path: "calc.py",
      start: 1,
      end: 2,
      text: "def add",
      thread: "t1",
      comment: "Yes",
    }),
  ).toEqual({
    id: ID,
    thread: "t1",
    path: "calc.py",
    where: "calc.py, lines 1-2",
    reply: "The user's reply in the thread:\n\nYes",
    told: "The user's reply on spot's page, in the thread on calc.py, lines 1-2:\n\nYes",
  });
});

test("US9. Given a reply to a comment on no file, when its work is made, then it has no file, and the main loop is told its thread is on no file", () => {
  expect(replied({ thread: "t1", comment: "And?" })).toEqual({
    id: ID,
    thread: "t1",
    reply: "The user's reply in the thread:\n\nAnd?",
    told: "The user's reply on spot's page, in the thread on no file:\n\nAnd?",
  });
});

const COMMAS: Thread = {
  id: "t1",
  path: "README.md",
  lines: { start: 3, end: 4, text: "first, second" },
  exchanges: [
    {
      id: "t1",
      comment: "No comma before a list's last item.",
      state: "done",
      messages: [{ id: "m1", text: "Removed the comma." }],
    },
    { id: "r1", comment: "And keep it so everywhere.", state: "done" },
  ],
  resolved: true,
};

const QUESTION: Thread = {
  id: "t2",
  exchanges: [{ id: "t2", comment: "Where to start?", state: "doing" }],
};

const PROMPT = "A comment from spot's page:\n\nWhere to start?";

function talkOf(...threads: Thread[]) {
  return talkOfThreads(threads);
}

test("US9. Given a resolved thread on selected lines and an open one on no file, when the main loop is told the review, then each thread names its place, whether it's resolved, and the selected text, then its talk in the order said, the threads in the order they opened", () => {
  expect(reviewTold(talkOf(COMMAS, QUESTION))).toBe(
    `What was said on spot's page in this working tree, each thread in the order it opened, its talk in the order said:

<review>
<thread>
On README.md, lines 3-4, resolved.

The text that the user selected on them:

<selected>
first, second
</selected>

<user>
No comma before a list's last item.
</user>

<worker>
Removed the comma.
</worker>

<user>
And keep it so everywhere.
</user>
</thread>

<thread>
On no file.

<user>
Where to start?
</user>
</thread>
</review>`,
  );
});

test("Given a thread on a removed line of the pull request's diff, when the main loop is told the review, then the thread names the line's side of the diff", () => {
  const thread: Thread = {
    id: "t3",
    path: "a.ts",
    diff: true,
    lines: { start: 7, end: 7, side: "old" },
    exchanges: [{ id: "t3", comment: "Why remove it?", state: "done" }],
  };
  expect(reviewTold(talkOf(thread))).toBe(
    `What was said on spot's page in this working tree, each thread in the order it opened, its talk in the order said:

<review>
<thread>
On a.ts, line 7 of the old side of the pull request's diff.

<user>
Why remove it?
</user>
</thread>
</review>`,
  );
});

test("Given no thread, when the main loop is told the review, then there is nothing to tell", () => {
  expect(reviewTold(talkOf())).toBeUndefined();
});

test("Given a review, when a comment's prompt is made with it, then the review comes before the comment", () => {
  expect(withReview(PROMPT, talkOf(QUESTION))).toBe(
    `What was said on spot's page before this comment, each thread in the order it opened, its talk in the order said:

<review>
<thread>
On no file.

<user>
Where to start?
</user>
</thread>
</review>

${PROMPT}`,
  );
});

test("Given a review whose threads hold nothing to say, when a comment's prompt is made with it, then the prompt is the comment alone", () => {
  const [talk] = talkOf(QUESTION);
  if (talk === undefined) throw new Error("the review holds no thread");
  expect(withReview(PROMPT, [{ ...talk, spoken: [] }])).toBe(PROMPT);
});

test("Given what was said in other threads, when a reply is made with it, then that talk comes before the reply", () => {
  expect(withNews("The user's reply in the thread:\n\nYes", talkOf(QUESTION))).toBe(
    `What was said in spot's page's other threads since you last heard from the page:

<review>
<thread>
On no file.

<user>
Where to start?
</user>
</thread>
</review>

The user's reply in the thread:\n\nYes`,
  );
});

test("Given nothing said in other threads, when a reply is made with it, then the reply goes alone", () => {
  expect(withNews("The user's reply in the thread:\n\nYes", [])).toBe(
    "The user's reply in the thread:\n\nYes",
  );
});

test("Given a worker's words in a thread on lines, when the main loop is told them, then it's told the thread's place and the words", () => {
  expect(messageTold("README.md, line 3", { text: "Removed the comma." })).toBe(
    "spot's worker wrote in the thread on README.md, line 3:\n\nRemoved the comma.",
  );
});

test("US9. Given a worker's card of one pick in a thread on no file, when the main loop is told it, then it's told the question and each option, the recommended one marked", () => {
  const question = {
    question: "Which number?",
    header: "Number",
    options: [
      { label: "42", description: "As the tests say." },
      { label: "41", description: "As it reads now." },
    ],
    multiSelect: false,
    recommended: "42",
  };
  expect(messageTold(undefined, { questions: [question] })).toBe(
    "spot's worker wrote in the thread on no file:\n\nOn a card: Which number?\n- 42: As the tests say. (recommended)\n- 41: As it reads now.",
  );
});

test("Given a worker's card of two questions, one of many picks, when the main loop is told it, then each question is told apart, the one of many picks saying so", () => {
  const one = {
    question: "Which file?",
    header: "File",
    options: [{ label: "a.md", description: "" }],
    multiSelect: false,
    recommended: "a.md",
  };
  const many = {
    question: "Which checks?",
    header: "Checks",
    options: [
      { label: "lint", description: "Fast." },
      { label: "tests", description: "Slow." },
    ],
    multiSelect: true,
    recommended: "tests",
  };
  expect(messageTold("a.md", { questions: [one, many] })).toBe(
    "spot's worker wrote in the thread on a.md:\n\nOn a card: Which file?\n- a.md (recommended)\n\nOn a card, any of whose options the user may pick: Which checks?\n- lint: Fast.\n- tests: Slow. (recommended)",
  );
});

const NEITHER =
  'the thread takes one of "text", your words, or "questions", a card for the user to pick from';
const CARD = {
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
  expect(saidOf({ questions: [CARD] })).toEqual({ questions: [CARD] });
});

test("Given a card whose recommended option is none of its options, when the tool's input is read, then it refuses, naming the card's form", () => {
  expect(thrown(() => saidOf({ questions: [{ ...CARD, recommended: "plus" }] }))).toEqual({
    type: WrongMessage,
    message:
      'a card\'s "questions" must be a list of { "question": <text>, "header": <text>, "options": [{ "label": <text>, "description": <text> }, ...], "multiSelect": <true or false>, "recommended": <the label of one of its options> }, each with one option or more, not {"question":"Which name?","header":"Name","options":[{"label":"sum","description":"As the README say… at 0',
  });
});

test("Given words and a card at once, when the tool's input is read, then it refuses, naming the two forms", () => {
  expect(thrown(() => saidOf({ text: "Pick one.", questions: [CARD] }))).toEqual({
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

test("Given the tag that a prompt puts around the lines that the user saw, when the worker's prompt is read, then it names that tag", () => {
  const worker = join(import.meta.dir, "../../../../../../plugins/spot/agents/worker.md");
  expect(readFileSync(worker, "utf-8")).toContain("<seen>");
});
