import { expect, test } from "bun:test";
import { routeOf, type Asked } from "../../../../../plugins/spot/hooks/commands";
import {
  namesCame,
  namesRequest,
  passageEnded,
  passagePartsOf,
  passageRequest,
} from "../../../../../plugins/spot/hooks/domain/translation";
import { WrongMessage } from "../../../../../plugins/spot/contract/message";
import { thrown } from "../thrown";

const ID = "16327cd5-aec0-48d6-8720-7627ac96265f";

function workOf(command: string, params: Record<string, unknown>): Asked {
  const route = routeOf(command);
  if (route?.to !== "worker") throw new Error(`${command} goes to no worker`);
  return route.work(params, ID);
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

test("Given a passage, when its route is read, then it asks a model for the passage's translation, whose parts go as they come", () => {
  expect(routeOf("passage")).toEqual({
    to: "model",
    request: passageRequest,
    partsOf: passagePartsOf,
    result: passageEnded,
  });
});

test("Given a file's names, when their route is read, then it asks a model for them, which come whole", () => {
  expect(routeOf("names")).toEqual({ to: "model", request: namesRequest, result: namesCame });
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

test("Given a comment on one line, when its work is made, then its prompt names the file and the line, then the comment without its spaces at either end, under its id, its thread's, its file, and where it lies, and the main loop is told the same words", () => {
  const prompt = "A comment from spot's page on README.md, line 3:\n\nWhy does this line say 41?";
  expect(
    workOf("comment", {
      path: "README.md",
      start: 3,
      end: 3,
      comment: " Why does this line say 41? ",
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

function promptOf(params: Record<string, unknown>): unknown {
  const work = workOf("comment", params);
  return "prompt" in work ? work.prompt : undefined;
}

test("Given a comment on removed lines of the pull request's diff, when its prompt is made, then it names the file, the lines on the old side, and that they're of the pull request's diff", () => {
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

test("Given a comment on a cell whose header has text, when its prompt is made, then it names the cell by its column's header and its text, as JSON quotes them", () => {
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

test("Given a comment on a line with the lines that the user saw around it, when its prompt is made, then its first line names the file and the line, then those lines, then the comment", () => {
  expect(
    promptOf({ path: "a.md", start: 2, end: 2, seen: "1\tone\n2\ttwo", comment: "Why?" }),
  ).toBe(
    "A comment from spot's page on a.md, line 2:\n\nThe file around there as the user saw it, each line after its number:\n\n<seen>\n1\tone\n2\ttwo\n</seen>\n\nWhy?",
  );
});

test("Given a comment on no file, when its work is made, then its prompt names no file, and it has no file", () => {
  expect(workOf("comment", { comment: " Where to start? " })).toEqual({
    id: ID,
    thread: ID,
    prompt: "A comment from spot's page:\n\nWhere to start?",
    told: "A comment from spot's page:\n\nWhere to start?",
  });
});

test("Given a reply on lines of a file, when its work is made, then it carries the user's words alone, under its id, its thread's, its file, and where it lies, and the main loop is told them with the thread's place", () => {
  expect(
    workOf("reply", {
      path: "calc.py",
      start: 1,
      end: 2,
      text: "def add",
      thread: "t1",
      comment: " Yes ",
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

test("Given a reply to a comment on no file, when its work is made, then it has no file, and the main loop is told its thread is on no file", () => {
  expect(workOf("reply", { thread: "t1", comment: "And?" })).toEqual({
    id: ID,
    thread: "t1",
    reply: "The user's reply in the thread:\n\nAnd?",
    told: "The user's reply on spot's page, in the thread on no file:\n\nAnd?",
  });
});

test("Given a reply that names no thread, when its work is made, then it refuses, naming the thread", () => {
  expect(thrown(() => workOf("reply", { path: "a.md", comment: "Yes" }))).toEqual({
    type: WrongMessage,
    message: 'a reply\'s "thread" must be the id of its thread, not left out',
  });
});

test("Given a comment on lines with no path, when its work is made, then it refuses, naming the path", () => {
  expect(thrown(() => workOf("comment", { start: 1, end: 2, comment: "x" }))).toEqual({
    type: WrongMessage,
    message:
      "a comment's \"path\" must be the path of a file from the repository's top, not left out",
  });
});

test("Given a reply with an empty path, when its work is made, then it refuses, naming the reply's path", () => {
  expect(thrown(() => workOf("reply", { path: "", thread: "t1", comment: "x" }))).toEqual({
    type: WrongMessage,
    message: 'a reply\'s "path" must be the path of a file from the repository\'s top, not ""',
  });
});

test("Given a comment of spaces alone, when its work is made, then it refuses, naming the comment", () => {
  expect(thrown(() => workOf("comment", { path: "a.md", comment: "  " }))).toEqual({
    type: WrongMessage,
    message: 'a comment\'s "comment" must be the text that the user wrote, not "  "',
  });
});

test("Given a reply whose comment is no text, when its work is made, then it refuses, naming the reply's comment", () => {
  expect(thrown(() => workOf("reply", { path: "a.md", thread: "t1", comment: 1 }))).toEqual({
    type: WrongMessage,
    message: 'a reply\'s "comment" must be the text that the user wrote, not 1',
  });
});
