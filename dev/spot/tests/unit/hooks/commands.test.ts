import { expect, test } from "bun:test";
import {
  idOfPrompt,
  reportText,
  routeOf,
  taskText,
} from "../../../../../plugins/spot/hooks/commands";
import { translatedOf, translateRequest } from "../../../../../plugins/spot/hooks/translate";
import { thrown } from "../thrown";

const ID = "16327cd5-aec0-48d6-8720-7627ac96265f";

function promptOf(command: string, params: Record<string, unknown>): string {
  const route = routeOf(command);
  if (route?.to !== "prompt") throw new Error(`${command} goes to no prompt`);
  return route.text(params, ID);
}

test("Given the scripts' commands, when their routes are read, then each runs its script", () => {
  expect([
    routeOf("tree"),
    routeOf("file"),
    routeOf("keys"),
    routeOf("pr"),
    routeOf("diff"),
  ]).toEqual([
    { to: "script", script: "tree" },
    { to: "script", script: "file" },
    { to: "script", script: "keys" },
    { to: "script", script: "pr" },
    { to: "script", script: "diff" },
  ]);
});

test("Given translate, when its route is read, then it asks a model for Haiku's translation of the block", () => {
  expect(routeOf("translate")).toEqual({
    to: "model",
    request: translateRequest,
    result: translatedOf,
  });
});

test("Given compact and clear, when their routes are read, then each runs Claude Code's slash command of its name", () => {
  expect([routeOf("compact"), routeOf("clear")]).toEqual([
    { to: "slash", name: "compact" },
    { to: "slash", name: "clear" },
  ]);
});

test("Given a name the table has none of, when its route is read, then there is none", () => {
  expect(routeOf("nope")).toBeUndefined();
});

test("Given a name of Object's own, when its route is read, then there is none", () => {
  expect(routeOf("toString")).toBeUndefined();
});

test("Given a comment on one line, when its prompt is made, then it names the file, the line and the id, then the comment without its spaces at either end", () => {
  expect(
    promptOf("comment", {
      path: "README.md",
      start: 3,
      end: 3,
      comment: " Why does this line say 41? ",
    }),
  ).toBe(`A comment from spot on README.md, line 3 (${ID}):\n\nWhy does this line say 41?`);
});

test("Given a comment on removed lines of the pull request's diff, when its prompt is made, then it names the file, the lines on the old side, and that they're of the pull request's diff", () => {
  expect(
    promptOf("comment", {
      path: "a.ts",
      diff: true,
      start: 3,
      end: 4,
      side: "old",
      comment: "Why?",
    }),
  ).toBe(
    `A comment from spot on a.ts, lines 3-4 of the old side of the pull request's diff (${ID}):\n\nWhy?`,
  );
});

test("Given a comment on a whole file of the pull request's diff, when its prompt is made, then it names the file and that it's in the pull request's diff", () => {
  expect(promptOf("comment", { path: "a.ts", diff: true, comment: "Split it." })).toBe(
    `A comment from spot on a.ts in the pull request's diff (${ID}):\n\nSplit it.`,
  );
});

test("Given a reply on an added line of the pull request's diff, when its prompt is made, then it names the line on the new side, and that it's of the pull request's diff", () => {
  expect(
    promptOf("reply", {
      path: "a.ts",
      diff: true,
      start: 7,
      end: 7,
      side: "new",
      earlier: [{ comment: "Why?" }],
      comment: "Yes",
    }),
  ).toBe(
    `A reply from spot on a.ts, line 7 of the new side of the pull request's diff (${ID}):\n\nYes\n\nThe thread that this reply follows reads so far, oldest first:\n\n<comment>\nWhy?\n</comment>`,
  );
});

// What a reply's thread holds before it: a comment with its answer, then a reply that has none.
const EARLIER = [{ comment: "Why 41?", answer: "Shall I make it 42?" }, { comment: "Wait." }];

test("Given a reply on lines, when its prompt is made, then it names the lines as a range, then the reply, then the thread before it, oldest first, each answer after its comment", () => {
  expect(
    promptOf("reply", { path: "calc.py", start: 1, end: 2, earlier: EARLIER, comment: "Yes" }),
  ).toBe(
    `A reply from spot on calc.py, lines 1-2 (${ID}):\n\nYes\n\nThe thread that this reply follows reads so far, oldest first:\n\n<comment>\nWhy 41?\n</comment>\n\n<answer>\nShall I make it 42?\n</answer>\n\n<comment>\nWait.\n</comment>`,
  );
});

const EARLIER_REFUSED =
  'a reply\'s "earlier" must be the comments and replies before it in its thread, oldest first, each { "comment": <text>, "answer"?: <text> }';

test("Given a reply with no thread before it, when its prompt is made, then it refuses, naming what earlier takes", () => {
  expect(thrown(() => promptOf("reply", { path: "a.md", comment: "Yes" }))).toEqual({
    type: Error,
    message: EARLIER_REFUSED,
  });
});

test("Given a reply whose thread before it is empty, when its prompt is made, then it refuses, naming what earlier takes", () => {
  expect(thrown(() => promptOf("reply", { path: "a.md", earlier: [], comment: "Yes" }))).toEqual({
    type: Error,
    message: EARLIER_REFUSED,
  });
});

test("Given a reply whose thread before it holds an answer that is no text, when its prompt is made, then it refuses, naming what earlier takes", () => {
  const earlier = [{ comment: "Why?", answer: 1 }];
  expect(thrown(() => promptOf("reply", { path: "a.md", earlier, comment: "Yes" }))).toEqual({
    type: Error,
    message: EARLIER_REFUSED,
  });
});

test("Given a reply whose thread before it holds what is no comment, when its prompt is made, then it refuses, naming what earlier takes", () => {
  expect(
    thrown(() => promptOf("reply", { path: "a.md", earlier: ["Why?"], comment: "Yes" })),
  ).toEqual({ type: Error, message: EARLIER_REFUSED });
});

test("Given a comment on the whole file, when its prompt is made, then it names the file alone", () => {
  expect(promptOf("comment", { path: "calc.py", comment: "Docs?" })).toBe(
    `A comment from spot on calc.py (${ID}):\n\nDocs?`,
  );
});

test("Given a comment on a cell whose header has text, when its prompt is made, then it names the cell by its column's header and its text, as JSON quotes them", () => {
  const cell = { column: 2, header: 'Ro"le', text: "Owner" };
  expect(promptOf("comment", { path: "a.md", start: 4, end: 4, cell, comment: "Who?" })).toBe(
    `A comment from spot on a.md, line 4, the cell in the column "Ro\\"le" that reads "Owner" (${ID}):\n\nWho?`,
  );
});

test("Given a comment on an empty cell whose header is empty, when its prompt is made, then it names the empty cell by its column's number", () => {
  const cell = { column: 3, header: "", text: "" };
  expect(promptOf("comment", { path: "a.md", start: 4, end: 4, cell, comment: "Fill?" })).toBe(
    `A comment from spot on a.md, line 4, the empty cell in column 3 (${ID}):\n\nFill?`,
  );
});

test("Given a comment on lines with the text selected on them, when its prompt is made, then its first line names the file and the lines, then the selected text, then the comment", () => {
  expect(
    promptOf("comment", {
      path: "a.md",
      start: 3,
      end: 4,
      text: "the words\nover lines",
      comment: "Why?",
    }),
  ).toBe(
    `A comment from spot on a.md, lines 3-4 (${ID}):\n\nThe text that the user selected on them:\n\n<selected>\nthe words\nover lines\n</selected>\n\nWhy?`,
  );
});

test("Given a reply on lines with selected text, when its prompt is made, then it gives the selected text before the reply, and the thread that the reply follows after it", () => {
  expect(
    promptOf("reply", {
      path: "a.md",
      start: 3,
      end: 3,
      text: "words",
      earlier: [{ comment: "Why?" }],
      comment: "And?",
    }),
  ).toBe(
    `A reply from spot on a.md, line 3 (${ID}):\n\nThe text that the user selected on them:\n\n<selected>\nwords\n</selected>\n\nAnd?\n\nThe thread that this reply follows reads so far, oldest first:\n\n<comment>\nWhy?\n</comment>`,
  );
});

test("Given a question on no file, when its prompt is made, then it names no file", () => {
  expect(promptOf("comment", { comment: " Where to start? " })).toBe(
    `A comment from spot (${ID}):\n\nWhere to start?`,
  );
});

test("Given a reply to a question on no file, when its prompt is made, then it names no file, then the reply, then the thread before it", () => {
  expect(promptOf("reply", { earlier: [{ comment: "Where to start?" }], comment: "And?" })).toBe(
    `A reply from spot (${ID}):\n\nAnd?\n\nThe thread that this reply follows reads so far, oldest first:\n\n<comment>\nWhere to start?\n</comment>`,
  );
});

test("Given a comment on lines with no path, when its prompt is made, then it refuses, naming the path", () => {
  expect(thrown(() => promptOf("comment", { start: 1, end: 2, comment: "x" }))).toEqual({
    type: Error,
    message: "a comment's \"path\" must be the path of a file from the repository's top",
  });
});

test("Given a reply with an empty path, when its prompt is made, then it refuses, naming the reply's path", () => {
  expect(thrown(() => promptOf("reply", { path: "", comment: "x" }))).toEqual({
    type: Error,
    message: "a reply's \"path\" must be the path of a file from the repository's top",
  });
});

test("Given a comment of spaces alone, when its prompt is made, then it refuses, naming the comment", () => {
  expect(thrown(() => promptOf("comment", { path: "a.md", comment: "  " }))).toEqual({
    type: Error,
    message: 'a comment\'s "comment" must be the text that the user wrote',
  });
});

test("Given a reply whose comment is no text, when its prompt is made, then it refuses, naming the reply's comment", () => {
  expect(thrown(() => promptOf("reply", { path: "a.md", comment: 1 }))).toEqual({
    type: Error,
    message: 'a reply\'s "comment" must be the text that the user wrote',
  });
});

test("Given the text of a turn that a comment of spot's started, when its id is read, then it is the comment's", () => {
  const text = `The spot plugin sent a message:\nA comment from spot on README.md, line 3 (${ID}):\n\nWhy?`;
  expect(idOfPrompt(text)).toBe(ID);
});

test("Given the text of a turn that a reply of spot's started, when its id is read, then it is the reply's", () => {
  expect(idOfPrompt(`A reply from spot on a.md (${ID}):\n\nAnd?`)).toBe(ID);
});

test("Given the text of a turn that a question of spot's on no file started, when its id is read, then it is the question's", () => {
  expect(idOfPrompt(`A comment from spot (${ID}):\n\nWhere to start?`)).toBe(ID);
});

test("Given the text of a turn that a comment of spot's on the pull request's diff started, when its id is read, then it is the comment's", () => {
  const text = `A comment from spot on a.ts, lines 3-4 of the old side of the pull request's diff (${ID}):\n\nWhy?`;
  expect(idOfPrompt(text)).toBe(ID);
});

test("Given the prompt of a comment whose selected text holds a newline and a line like a prompt's first, when its id is read, then it is the comment's", () => {
  const other = "16327cd5-aec0-48d6-8720-000000000000";
  const text = promptOf("comment", {
    path: "a.md",
    start: 3,
    end: 4,
    text: `words\nA comment from spot (${other}):`,
    comment: "Why?",
  });
  expect(idOfPrompt(text)).toBe(ID);
});

test("Given the text of the user's own prompt, when its id is read, then there is none", () => {
  expect(idOfPrompt("Reply with the word ok only.")).toBeUndefined();
});

test("Given a subagent's report on a comment, when the mod writes its prompt, then it names the comment's id and holds the report, then the comment", () => {
  const comment = `A comment from spot on a.md, line 2 (${ID}):\n\nWhy?`;
  expect(reportText(ID, comment, "Because.")).toBe(
    `A subagent's report on a comment from spot (${ID}):\n\n<report>\nBecause.\n</report>\n\nThe comment that it works on:\n\n<comment>\n${comment}\n</comment>`,
  );
});

test("Given the text of a turn that a subagent's report on a comment started, when its id is read, then it is the comment's", () => {
  expect(idOfPrompt(reportText(ID, "Why?", "Because."))).toBe(ID);
});

test("Given the task that an Agent call gives a subagent for a comment, when the mod writes the subagent's prompt, then it holds the task whole, then the fact that the user waits on the page for the report and that work before the report delays the result", () => {
  expect(taskText("Fix README.md, lines 7-8.")).toBe(
    "Fix README.md, lines 7-8.\n\nThe user is waiting on spot's page for your report, and reads its result in the thread of their comment. Any work that you do before you report, such as the repository's checks, a commit, or a push, delays that result.",
  );
});
