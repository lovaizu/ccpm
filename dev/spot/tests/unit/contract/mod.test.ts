import { expect, test } from "bun:test";
import { WrongMessage } from "../../../../../plugins/spot/contract/message";
import { isToldTo, permissionAskedOf, toldByModOf } from "../../../../../plugins/spot/contract/mod";
import { thrown } from "../thrown";

// Each body as the mod writes it, read from its JSON as the server reads it.
function told(to: Parameters<typeof toldByModOf>[0], body: string): unknown {
  return toldByModOf(to, JSON.parse(body));
}

const ENDING =
  'an ending must hold one of "failed", the text of why the work failed, or "stopped": true';

const COLOR = {
  question: "Which color do you prefer?",
  header: "Color",
  options: [{ label: "Blue", description: "A cool, calm color." }],
  multiSelect: false,
  recommended: "Blue",
};

const MESSAGE =
  'a message must hold one of "text", the words that the worker wrote, or "questions", its card';

const ASKED = { request: "p1", tool: "Bash", input: { command: "touch made.txt" } };
const ASKED_REFUSAL =
  'a permission request must be { "id": <a command\'s id>, "request": <its id>, "tool": <the tool\'s name>, "input": <the tool\'s arguments, a JSON object> }';

test("Given a result of any value under an id, when toldByModOf reads a result, then it gives the id and the value", () => {
  expect(told("/results", '{"id":"c1","result":{"paths":["a"]}}')).toEqual({
    to: "/results",
    id: "c1",
    result: { paths: ["a"] },
  });
});

test("Given a part of a result under an id, when toldByModOf reads a part, then it gives the id and the part", () => {
  expect(told("/parts", '{"id":"c1","part":[{"id":0}]}')).toEqual({
    to: "/parts",
    id: "c1",
    part: [{ id: 0 }],
  });
});

test("Given a part of a result with no id, when toldByModOf reads a part, then it refuses, naming the id", () => {
  expect(thrown(() => told("/parts", "{}"))).toEqual({
    type: WrongMessage,
    message: `a part's "id" must be a command's id, not left out`,
  });
});

test("Given a result whose id is a number, when toldByModOf reads a result, then it refuses, naming the id", () => {
  expect(thrown(() => told("/results", '{"id":1,"result":1}'))).toEqual({
    type: WrongMessage,
    message: `a result's "id" must be a command's id, not 1`,
  });
});

test("Given a failure with spaces at its ends, when toldByModOf reads an ending, then it gives the id and why it failed without them", () => {
  expect(told("/endings", '{"id":"c1","failed":" spot: it failed. "}')).toEqual({
    id: "c1",
    to: "/endings",
    ending: { failed: "spot: it failed." },
  });
});

test("Given work that the user stopped, when toldByModOf reads an ending, then it gives the id and stopped", () => {
  expect(told("/endings", '{"id":"c1","stopped":true}')).toEqual({
    to: "/endings",
    id: "c1",
    ending: { stopped: true },
  });
});

test("Given a failure of spaces alone, when toldByModOf reads an ending, then it refuses, naming the two forms", () => {
  expect(thrown(() => told("/endings", '{"id":"c1","failed":" "}'))).toEqual({
    type: WrongMessage,
    message: `${ENDING}, not {"id":"c1","failed":" "}`,
  });
});

test("Given a failure that is no text, when toldByModOf reads an ending, then it refuses, naming the two forms", () => {
  expect(thrown(() => told("/endings", '{"id":"c1","failed":true}'))).toEqual({
    type: WrongMessage,
    message: `${ENDING}, not {"id":"c1","failed":true}`,
  });
});

test("Given neither a failure nor stopped, when toldByModOf reads an ending, then it refuses, naming the two forms", () => {
  expect(thrown(() => told("/endings", '{"id":"c1"}'))).toEqual({
    type: WrongMessage,
    message: `${ENDING}, not {"id":"c1"}`,
  });
});

test("Given both a failure and stopped, when toldByModOf reads an ending, then it refuses, naming the two forms", () => {
  expect(thrown(() => told("/endings", '{"id":"c1","failed":"b","stopped":true}'))).toEqual({
    type: WrongMessage,
    message: `${ENDING}, not {"id":"c1","failed":"b","stopped":true}`,
  });
});

test("Given stopped as false, when toldByModOf reads an ending, then it refuses, naming the two forms", () => {
  expect(thrown(() => told("/endings", '{"id":"c1","stopped":false}'))).toEqual({
    type: WrongMessage,
    message: `${ENDING}, not {"id":"c1","stopped":false}`,
  });
});

test("Given an ending with no id, when toldByModOf reads an ending, then it refuses, naming the id", () => {
  expect(thrown(() => told("/endings", '{"stopped":true}'))).toEqual({
    type: WrongMessage,
    message: `an ending's "id" must be a command's id, not left out`,
  });
});

test("Given the state waiting, when toldByModOf reads a state, then it gives the id and waiting", () => {
  expect(told("/states", '{"id":"c1","state":"waiting"}')).toEqual({
    to: "/states",
    id: "c1",
    state: "waiting",
  });
});

test("Given the state doing, when toldByModOf reads a state, then it gives the id and doing", () => {
  expect(told("/states", '{"id":"c1","state":"doing"}')).toEqual({
    to: "/states",
    id: "c1",
    state: "doing",
  });
});

test("Given the state done, when toldByModOf reads a state, then it gives the id and done", () => {
  expect(told("/states", '{"id":"c1","state":"done"}')).toEqual({
    to: "/states",
    id: "c1",
    state: "done",
  });
});

test("Given the state running, when toldByModOf reads a state, then it refuses, naming the three states", () => {
  expect(thrown(() => told("/states", '{"id":"c1","state":"running"}'))).toEqual({
    type: WrongMessage,
    message: `a state's "state" must be "waiting", "doing", or "done", not "running"`,
  });
});

test("Given a state with no id, when toldByModOf reads a state, then it refuses, naming the id", () => {
  expect(thrown(() => told("/states", '{"state":"doing"}'))).toEqual({
    type: WrongMessage,
    message: `a state's "id" must be a command's id, not left out`,
  });
});

test("Given a worker's words with spaces at their ends, when toldByModOf reads a message, then it gives the id and the words without them", () => {
  expect(told("/messages", '{"id":"c1","text":"  Looking at it.\\n"}')).toEqual({
    to: "/messages",
    id: "c1",
    said: { text: "Looking at it." },
  });
});

test("Given a card under an id, when toldByModOf reads a message, then it gives the id and the questions", () => {
  expect(told("/messages", JSON.stringify({ id: "c1", questions: [COLOR] }))).toEqual({
    to: "/messages",
    id: "c1",
    said: { questions: [COLOR] },
  });
});

test("Given a card whose question recommends no option of its own, when toldByModOf reads a message, then it refuses, naming the card's form", () => {
  expect(
    thrown(() =>
      told(
        "/messages",
        JSON.stringify({ id: "c1", questions: [{ ...COLOR, recommended: "Red" }] }),
      ),
    ),
  ).toEqual({
    type: WrongMessage,
    message: `a card's "questions" must be a list of { "question": <text>, "header": <text>, "options": [{ "label": <text>, "description": <text> }, ...], "multiSelect": <true or false>, "recommended": <the label of one of its options> }, each with one option or more, not {"question":"Which color do you prefer?","header":"Color","options":[{"label":"Blue","description":"… at 0`,
  });
});

test("Given words of spaces alone, when toldByModOf reads a message, then it refuses, naming the two forms", () => {
  expect(thrown(() => told("/messages", '{"id":"c1","text":"  "}'))).toEqual({
    type: WrongMessage,
    message: `${MESSAGE}, not "  " at text`,
  });
});

test("Given words that are no text, when toldByModOf reads a message, then it refuses, naming the two forms", () => {
  expect(thrown(() => told("/messages", '{"id":"c1","text":1}'))).toEqual({
    type: WrongMessage,
    message: `${MESSAGE}, not 1 at text`,
  });
});

test("Given neither words nor a card, when toldByModOf reads a message, then it refuses, naming the two forms", () => {
  expect(thrown(() => told("/messages", '{"id":"c1"}'))).toEqual({
    type: WrongMessage,
    message: `${MESSAGE}, not left out at text`,
  });
});

test("Given both words and a card, when toldByModOf reads a message, then it refuses, naming the two forms", () => {
  expect(
    thrown(() =>
      told("/messages", JSON.stringify({ id: "c1", text: "Which?", questions: [COLOR] })),
    ),
  ).toEqual({
    type: WrongMessage,
    message: `${MESSAGE}, not [{"question":"Which color do you prefer?","header":"Color","options":[{"label":"Blue","description":… at questions`,
  });
});

test("Given a message with no id, when toldByModOf reads a message, then it refuses, naming the id", () => {
  expect(thrown(() => told("/messages", '{"text":"Looking."}'))).toEqual({
    type: WrongMessage,
    message: `a message's "id" must be a command's id, not left out`,
  });
});

test("Given a permission request, when permissionAskedOf reads it, then it gives the id and the request", () => {
  expect(permissionAskedOf({ id: "c1", ...ASKED })).toEqual({
    id: "c1",
    asked: ASKED,
  });
});

test("Given a permission request of no tool, when permissionAskedOf reads it, then it refuses, naming the request's form", () => {
  expect(thrown(() => permissionAskedOf({ id: "c1", ...ASKED, tool: "" }))).toEqual({
    type: WrongMessage,
    message: `${ASKED_REFUSAL}, not "" at tool`,
  });
});

test("Given a permission request whose input is text, when permissionAskedOf reads it, then it refuses, naming the request's form", () => {
  expect(thrown(() => permissionAskedOf({ id: "c1", ...ASKED, input: "touch" }))).toEqual({
    type: WrongMessage,
    message: `${ASKED_REFUSAL}, not "touch" at input`,
  });
});

test("Given a permission request with no id, when permissionAskedOf reads it, then it refuses, naming the id", () => {
  expect(thrown(() => permissionAskedOf(ASKED))).toEqual({
    type: WrongMessage,
    message: `a permission request's "id" must be a command's id, not left out`,
  });
});

test("Given a permission request's end, when toldByModOf reads an ended permission request, then it gives the id and the request", () => {
  expect(told("/permission-ends", JSON.stringify({ id: "c1", request: "p1" }))).toEqual({
    to: "/permission-ends",
    id: "c1",
    request: "p1",
  });
});

test("Given a permission request's end with no request, when toldByModOf reads an ended permission request, then it refuses, naming the request", () => {
  expect(thrown(() => told("/permission-ends", JSON.stringify({ id: "c1" })))).toEqual({
    type: WrongMessage,
    message: `an ended permission request's "request" must be the id that the mod gave the request, not left out`,
  });
});

test("Given what a session does, when toldByModOf reads it, then it gives the status without the header's Git and gh", () => {
  const context = { tokens: 1200, window: 200000, percent: 1 };
  expect(toldByModOf("/session", { isBusy: true, branch: "main", context })).toEqual({
    to: "/session",
    status: { isBusy: true, context },
  });
});

test("Given a path that the mod tells the server on, when isToldTo reads it, then it is one", () => {
  expect(isToldTo("/permission-ends")).toBe(true);
});

test("Given a path that the mod only asks, when isToldTo reads it, then it is none", () => {
  expect(isToldTo("/commands")).toBe(false);
});
