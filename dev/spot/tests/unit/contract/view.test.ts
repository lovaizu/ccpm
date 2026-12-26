import { expect, test } from "bun:test";
import { WrongMessage } from "../../../../../plugins/spot/contract/message";
import { viewOf } from "../../../../../plugins/spot/contract/view";
import { thrown } from "../thrown";

const CELL = { column: 1, header: "Name", text: "spot" };

test("Given a view with every field and the thread card open, when viewOf reads it, then it gives each field", () => {
  expect(
    viewOf({
      seen: ["a", "b"],
      picked: "README.md",
      open: { kind: "thread", id: "t1", extra: 1 },
      rendered: false,
      mode: "pr",
      extra: 1,
    }),
  ).toEqual({
    seen: ["a", "b"],
    picked: "README.md",
    open: { kind: "thread", id: "t1" },
    rendered: false,
    mode: "pr",
  });
});

test("Given a view with seen alone, when viewOf reads it, then it gives seen alone", () => {
  expect(viewOf({ seen: [] })).toEqual({ seen: [] });
});

test("Given the form open on the whole file, when viewOf reads it, then it gives the form with no range", () => {
  expect(viewOf({ seen: [], open: { kind: "form" } })).toEqual({
    seen: [],
    open: { kind: "form" },
  });
});

test("Given the form open on lines, when viewOf reads it, then it gives the form on those lines", () => {
  expect(viewOf({ seen: [], open: { kind: "form", range: { start: 2, end: 4, x: 1 } } })).toEqual({
    seen: [],
    open: { kind: "form", range: { start: 2, end: 4 } },
  });
});

test("Given the form open on a cell, when viewOf reads it, then it gives the form on the cell's line with the cell", () => {
  expect(
    viewOf({ seen: [], open: { kind: "form", range: { start: 3, end: 3, cell: CELL } } }),
  ).toEqual({ seen: [], open: { kind: "form", range: { start: 3, end: 3, cell: CELL } } });
});

test("Given the form open on a part of a JSON file, when viewOf reads it, then it gives the form on the part's lines with its path", () => {
  expect(
    viewOf({
      seen: [],
      open: { kind: "form", range: { start: 5, end: 9, jsonPath: "values[2]" } },
    }),
  ).toEqual({
    seen: [],
    open: { kind: "form", range: { start: 5, end: 9, jsonPath: "values[2]" } },
  });
});

test("Given the form open on text selected on lines, when viewOf reads it, then it gives the form on those lines with the text", () => {
  expect(
    viewOf({ seen: [], open: { kind: "form", range: { start: 2, end: 4, text: "a few\nwords" } } }),
  ).toEqual({
    seen: [],
    open: { kind: "form", range: { start: 2, end: 4, text: "a few\nwords" } },
  });
});

const OPEN =
  'a view\'s "open" must be { "kind": "thread", "id": <a thread\'s id> }, or { "kind": "form" } with "range": { "start": <line>, "end": <line> } where it is on lines, and "cell": { "column": <column>, "header": <text>, "text": <text> } where it is on a table\'s cell, and "jsonPath": <the path in the JSON, such as values[2]> where it is on a part of a JSON file, and "text": <text> where it is on the text that the user selected on them, or left out where no card is open';

test("Given a thread card with an empty id, when viewOf reads it, then it refuses, naming the card's forms", () => {
  expect(thrown(() => viewOf({ seen: [], open: { kind: "thread", id: "" } }))).toEqual({
    type: WrongMessage,
    message: `${OPEN}, not {"kind":"thread","id":""}`,
  });
});

test("Given a form card on lines that aren't lines, when viewOf reads it, then it refuses, naming the card's forms", () => {
  expect(
    thrown(() => viewOf({ seen: [], open: { kind: "form", range: { start: 4, end: 2 } } })),
  ).toEqual({
    type: WrongMessage,
    message: `${OPEN}, not {"kind":"form","range":{"start":4,"end":2}}`,
  });
});

test("Given a form card on lines with an empty text selected, when viewOf reads it, then it refuses, naming the card's forms", () => {
  expect(
    thrown(() =>
      viewOf({ seen: [], open: { kind: "form", range: { start: 2, end: 2, text: "" } } }),
    ),
  ).toEqual({
    type: WrongMessage,
    message: `${OPEN}, not {"kind":"form","range":{"start":2,"end":2,"text":""}}`,
  });
});

test("Given a card of another kind, when viewOf reads it, then it refuses, naming the card's forms", () => {
  expect(thrown(() => viewOf({ seen: [], open: { kind: "menu" } }))).toEqual({
    type: WrongMessage,
    message: `${OPEN}, not {"kind":"menu"}`,
  });
});

test("Given a card that is text, when viewOf reads it, then it refuses, naming the card's forms", () => {
  expect(thrown(() => viewOf({ seen: [], open: "form" }))).toEqual({
    type: WrongMessage,
    message: `${OPEN}, not "form"`,
  });
});

test("Given a list, when viewOf reads it, then it refuses, naming an object", () => {
  expect(thrown(() => viewOf([]))).toEqual({
    type: WrongMessage,
    message: "a view must be a JSON object, not []",
  });
});

const SEEN = 'a view\'s "seen" must be a list of the ids of messages';

test("Given no seen, when viewOf reads the view, then it refuses, naming seen", () => {
  expect(thrown(() => viewOf({}))).toEqual({
    type: WrongMessage,
    message: `${SEEN}, not left out`,
  });
});

test("Given seen holding an empty id, when viewOf reads the view, then it refuses, naming seen", () => {
  expect(thrown(() => viewOf({ seen: [""] }))).toEqual({
    type: WrongMessage,
    message: `${SEEN}, not "" at seen.0`,
  });
});

test("Given an empty picked path, when viewOf reads the view, then it refuses, naming picked", () => {
  expect(thrown(() => viewOf({ seen: [], picked: "" }))).toEqual({
    type: WrongMessage,
    message:
      'a view\'s "picked" must be the path of a file from the repository\'s top, or left out, not ""',
  });
});

test("Given rendered as text, when viewOf reads the view, then it refuses, naming rendered", () => {
  expect(thrown(() => viewOf({ seen: [], rendered: "yes" }))).toEqual({
    type: WrongMessage,
    message:
      'a view\'s "rendered" must be false where a Markdown, an HTML, or a JSON file shows its source lines, true or left out where it shows rendered, not "yes"',
  });
});

test("Given the mode as Local, when viewOf reads the view, then it refuses, naming mode", () => {
  expect(thrown(() => viewOf({ seen: [], mode: "local" }))).toEqual({
    type: WrongMessage,
    message:
      'a view\'s "mode" must be "pr" where the page shows the pull request\'s diff, or left out where it shows the repository\'s files, not "local"',
  });
});
