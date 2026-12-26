import { expect, test } from "bun:test";
import {
  messageTold,
  reviewOf,
  reviewTold,
  withNews,
  withReview,
} from "../../../../../plugins/spot/hooks/review";
import { WrongMessage } from "../../../../../plugins/spot/contract/message";
import type { Thread } from "../../../../../plugins/spot/contract/thread";
import { thrown } from "../thrown";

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
  return reviewOf(JSON.stringify(threads));
}

test("Given a resolved thread on selected lines and an open one on no file, when the main loop is told the review, then each thread names its place, whether it's resolved, and the selected text, then its talk in the order said, the threads in the order they opened", () => {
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

test("Given a worker's card of one pick in a thread on no file, when the main loop is told it, then it's told the question and each option, the recommended one marked", () => {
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

test("Given a server's review that isn't JSON, when it's read, then it's refused, naming the review", () => {
  expect(thrown(() => reviewOf("<html>"))).toEqual({
    type: WrongMessage,
    message: "the server's review must be JSON",
  });
});

test("Given a server's review that isn't a list of threads, when it's read, then it's refused, naming the form", () => {
  expect(thrown(() => reviewOf('{"threads":[]}'))).toEqual({
    type: WrongMessage,
    message:
      'the server\'s review must be the list of the threads that it keeps, not {"threads":[]}',
  });
});
