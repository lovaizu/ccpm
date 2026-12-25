import { expect, jest, test } from "bun:test";
import { WrongMessage } from "../../../../../plugins/spot/server/message";
import {
  commandOf,
  endingOf,
  messageOf,
  partOf,
  permissionAskedOf,
  permissionEndOf,
  permittedOf,
  Relay,
  resultOf,
  stateOf,
  whyRefused,
} from "../../../../../plugins/spot/server/relay";
import { thrown } from "../thrown";

const ID = "0d9bec9f-a12b-4862-851c-923e8844b970";

test("Given a command of lowercase letters and hyphens with its id and its parameters, when commandOf reads it, then it gives the three alone", () => {
  expect(commandOf(`{"id":"${ID}","command":"keys-read","params":{"a":1},"x":2}`)).toEqual({
    id: ID,
    command: "keys-read",
    params: { a: 1 },
  });
});

test("Given a command with no id, when commandOf reads it, then it refuses, naming the id", () => {
  expect(thrown(() => commandOf('{"command":"tree","params":{}}'))).toEqual({
    type: WrongMessage,
    message: `a command's "id" must be a command's id, not left out`,
  });
});

const NAME = 'a command\'s "command" must be a name of lowercase letters and hyphens';

test("Given a command named in capitals, when commandOf reads it, then it refuses, naming the name's form", () => {
  expect(thrown(() => commandOf(`{"id":"${ID}","command":"Tree","params":{}}`))).toEqual({
    type: WrongMessage,
    message: `${NAME}, not "Tree"`,
  });
});

test("Given a command whose name is no text, when commandOf reads it, then it refuses, naming the name's form", () => {
  expect(thrown(() => commandOf(`{"id":"${ID}","command":1,"params":{}}`))).toEqual({
    type: WrongMessage,
    message: `${NAME}, not 1`,
  });
});

test("Given a command with no parameters, when commandOf reads it, then it refuses, naming the parameters", () => {
  expect(thrown(() => commandOf(`{"id":"${ID}","command":"tree"}`))).toEqual({
    type: WrongMessage,
    message: `a command's "params" must be a JSON object, not left out`,
  });
});

test("Given a result of any value under an id, when resultOf reads it, then it gives the id and the value", () => {
  expect(resultOf('{"id":"c1","result":{"paths":["a"]}}')).toEqual({
    id: "c1",
    result: { paths: ["a"] },
  });
});

test("Given a part of a result under an id, when partOf reads it, then it gives the id and the part", () => {
  expect(partOf('{"id":"c1","part":[{"id":0}]}')).toEqual({ id: "c1", part: [{ id: 0 }] });
});

test("Given a result whose id is a number, when resultOf reads it, then it refuses, naming the id", () => {
  expect(thrown(() => resultOf('{"id":1,"result":1}'))).toEqual({
    type: WrongMessage,
    message: `a result's "id" must be a command's id, not 1`,
  });
});

test("Given a failure with spaces at its ends, when endingOf reads it, then it gives the id and why it failed without them", () => {
  expect(endingOf('{"id":"c1","failed":" spot: it failed. "}')).toEqual({
    id: "c1",
    ending: { failed: "spot: it failed." },
  });
});

test("Given work that the user stopped, when endingOf reads it, then it gives the id and stopped", () => {
  expect(endingOf('{"id":"c1","stopped":true}')).toEqual({ id: "c1", ending: { stopped: true } });
});

const ENDING =
  'an ending must hold one of "failed", the text of why the work failed, or "stopped": true';

test("Given a failure of spaces alone, when endingOf reads it, then it refuses, naming the two forms", () => {
  expect(thrown(() => endingOf('{"id":"c1","failed":" "}'))).toEqual({
    type: WrongMessage,
    message: `${ENDING}, not {"id":"c1","failed":" "}`,
  });
});

test("Given a failure that is no text, when endingOf reads it, then it refuses, naming the two forms", () => {
  expect(thrown(() => endingOf('{"id":"c1","failed":true}'))).toEqual({
    type: WrongMessage,
    message: `${ENDING}, not {"id":"c1","failed":true}`,
  });
});

test("Given neither a failure nor stopped, when endingOf reads it, then it refuses, naming the two forms", () => {
  expect(thrown(() => endingOf('{"id":"c1"}'))).toEqual({
    type: WrongMessage,
    message: `${ENDING}, not {"id":"c1"}`,
  });
});

test("Given both a failure and stopped, when endingOf reads them, then it refuses, naming the two forms", () => {
  expect(thrown(() => endingOf('{"id":"c1","failed":"b","stopped":true}'))).toEqual({
    type: WrongMessage,
    message: `${ENDING}, not {"id":"c1","failed":"b","stopped":true}`,
  });
});

test("Given stopped as false, when endingOf reads it, then it refuses, naming the two forms", () => {
  expect(thrown(() => endingOf('{"id":"c1","stopped":false}'))).toEqual({
    type: WrongMessage,
    message: `${ENDING}, not {"id":"c1","stopped":false}`,
  });
});

test("Given an ending with no id, when endingOf reads it, then it refuses, naming the id", () => {
  expect(thrown(() => endingOf('{"stopped":true}'))).toEqual({
    type: WrongMessage,
    message: `an ending's "id" must be a command's id, not left out`,
  });
});

test("Given the state waiting, when stateOf reads it, then it gives the id and waiting", () => {
  expect(stateOf('{"id":"c1","state":"waiting"}')).toEqual({ id: "c1", state: "waiting" });
});

test("Given the state doing, when stateOf reads it, then it gives the id and doing", () => {
  expect(stateOf('{"id":"c1","state":"doing"}')).toEqual({ id: "c1", state: "doing" });
});

test("Given the state done, when stateOf reads it, then it gives the id and done", () => {
  expect(stateOf('{"id":"c1","state":"done"}')).toEqual({ id: "c1", state: "done" });
});

test("Given the state running, when stateOf reads it, then it refuses, naming the three states", () => {
  expect(thrown(() => stateOf('{"id":"c1","state":"running"}'))).toEqual({
    type: WrongMessage,
    message: `a state's "state" must be "waiting", "doing", or "done", not "running"`,
  });
});

test("Given a state with no id, when stateOf reads it, then it refuses, naming the id", () => {
  expect(thrown(() => stateOf('{"state":"doing"}'))).toEqual({
    type: WrongMessage,
    message: `a state's "id" must be a command's id, not left out`,
  });
});

const COLOR = {
  question: "Which color do you prefer?",
  header: "Color",
  options: [{ label: "Blue", description: "A cool, calm color." }],
  multiSelect: false,
  recommended: "Blue",
};

const MESSAGE =
  'a message must hold one of "text", the words that the worker wrote, or "questions", its card';

test("Given a worker's words with spaces at their ends, when messageOf reads them, then it gives the id and the words without them", () => {
  expect(messageOf('{"id":"c1","text":"  Looking at it.\\n"}')).toEqual({
    id: "c1",
    message: { text: "Looking at it." },
  });
});

test("Given a card under an id, when messageOf reads it, then it gives the id and the questions", () => {
  expect(messageOf(JSON.stringify({ id: "c1", questions: [COLOR] }))).toEqual({
    id: "c1",
    message: { questions: [COLOR] },
  });
});

test("Given a card whose question recommends no option of its own, when messageOf reads it, then it refuses, naming the card's form", () => {
  expect(
    thrown(() =>
      messageOf(JSON.stringify({ id: "c1", questions: [{ ...COLOR, recommended: "Red" }] })),
    ),
  ).toEqual({
    type: WrongMessage,
    message: `a card's "questions" must be a list of { "question": <text>, "header": <text>, "options": [{ "label": <text>, "description": <text> }, ...], "multiSelect": <true or false>, "recommended": <the label of one of its options> }, each with one option or more, not {"question":"Which color do you prefer?","header":"Color","options":[{"label":"Blue","description":"… at 0`,
  });
});

test("Given words of spaces alone, when messageOf reads them, then it refuses, naming the two forms", () => {
  expect(thrown(() => messageOf('{"id":"c1","text":"  "}'))).toEqual({
    type: WrongMessage,
    message: `${MESSAGE}, not "  " at text`,
  });
});

test("Given words that are no text, when messageOf reads them, then it refuses, naming the two forms", () => {
  expect(thrown(() => messageOf('{"id":"c1","text":1}'))).toEqual({
    type: WrongMessage,
    message: `${MESSAGE}, not 1 at text`,
  });
});

test("Given neither words nor a card, when messageOf reads it, then it refuses, naming the two forms", () => {
  expect(thrown(() => messageOf('{"id":"c1"}'))).toEqual({
    type: WrongMessage,
    message: `${MESSAGE}, not left out at text`,
  });
});

test("Given both words and a card, when messageOf reads them, then it refuses, naming the two forms", () => {
  expect(
    thrown(() => messageOf(JSON.stringify({ id: "c1", text: "Which?", questions: [COLOR] }))),
  ).toEqual({
    type: WrongMessage,
    message: `${MESSAGE}, not [{"question":"Which color do you prefer?","header":"Color","options":[{"label":"Blue","description":… at questions`,
  });
});

test("Given a message with no id, when messageOf reads it, then it refuses, naming the id", () => {
  expect(thrown(() => messageOf('{"text":"Looking."}'))).toEqual({
    type: WrongMessage,
    message: `a message's "id" must be a command's id, not left out`,
  });
});

const ASKED = { request: "p1", tool: "Bash", input: { command: "touch made.txt" } };
const ASKED_REFUSAL =
  'a permission request must be { "id": <a command\'s id>, "request": <its id>, "tool": <the tool\'s name>, "input": <the tool\'s arguments, a JSON object> }';

test("Given a permission request, when permissionAskedOf reads it, then it gives the id and the request", () => {
  expect(permissionAskedOf(JSON.stringify({ id: "c1", ...ASKED }))).toEqual({
    id: "c1",
    asked: ASKED,
  });
});

test("Given a permission request of no tool, when permissionAskedOf reads it, then it refuses, naming the request's form", () => {
  expect(thrown(() => permissionAskedOf(JSON.stringify({ id: "c1", ...ASKED, tool: "" })))).toEqual(
    { type: WrongMessage, message: `${ASKED_REFUSAL}, not "" at tool` },
  );
});

test("Given a permission request whose input is text, when permissionAskedOf reads it, then it refuses, naming the request's form", () => {
  expect(
    thrown(() => permissionAskedOf(JSON.stringify({ id: "c1", ...ASKED, input: "touch" }))),
  ).toEqual({ type: WrongMessage, message: `${ASKED_REFUSAL}, not "touch" at input` });
});

test("Given a permission request with no id, when permissionAskedOf reads it, then it refuses, naming the id", () => {
  expect(thrown(() => permissionAskedOf(JSON.stringify(ASKED)))).toEqual({
    type: WrongMessage,
    message: `a permission request's "id" must be a command's id, not left out`,
  });
});

test("Given a permission request's end, when permissionEndOf reads it, then it gives the id and the request", () => {
  expect(permissionEndOf(JSON.stringify({ id: "c1", request: "p1" }))).toEqual({
    id: "c1",
    request: "p1",
  });
});

test("Given a permission request's end with no request, when permissionEndOf reads it, then it refuses, naming the request", () => {
  expect(thrown(() => permissionEndOf(JSON.stringify({ id: "c1" })))).toEqual({
    type: WrongMessage,
    message: `an ended permission request's "request" must be the id that the mod gave the request, not left out`,
  });
});

test("Given the page's decision, when permittedOf reads it, then it gives the id, the request, and the decision", () => {
  const permitted = { id: "c1", request: "p1", decision: "deny" as const };
  expect(permittedOf(JSON.stringify(permitted))).toEqual(permitted);
});

test("Given the page's decision of ask, when permittedOf reads it, then it refuses, naming the decisions", () => {
  expect(
    thrown(() => permittedOf(JSON.stringify({ id: "c1", request: "p1", decision: "ask" }))),
  ).toEqual({
    type: WrongMessage,
    message: `a decision's "decision" must be "allow" or "deny", not "ask"`,
  });
});

test("Given an object whose error is text, when whyRefused reads it, then it gives the error", () => {
  expect(whyRefused({ error: "no" })).toBe("no");
});

test("Given an object whose error is no text, when whyRefused reads it, then it gives no reason", () => {
  expect(whyRefused({ error: 1 })).toBeUndefined();
});

test("Given text, when whyRefused reads it, then it gives no reason", () => {
  expect(whyRefused("error")).toBeUndefined();
});

test("Given two commands held, when the mod takes them twice, then the first take gives both in order and the second none", () => {
  const relay = new Relay();
  relay.hold({ id: "1", command: "tree", params: {} });
  relay.hold({ id: "2", command: "keys", params: {} });
  expect([relay.take(), relay.take()]).toEqual([
    [
      { id: "1", command: "tree", params: {} },
      { id: "2", command: "keys", params: {} },
    ],
    [],
  ]);
});

test("Given commands that together pass 3 MiB, when the mod takes them, then each take gives as many as hold within it, and one longer than it alone", () => {
  const relay = new Relay();
  const MIB = 1024 * 1024;
  const sizes = [MIB, MIB, MIB, 4 * MIB];
  for (const [at, size] of sizes.entries()) {
    relay.hold({ id: String(at), command: "passage", params: { text: "x".repeat(size) } });
  }
  expect(
    [relay.take(), relay.take(), relay.take()].map((each) => each.map(({ id }) => id)),
  ).toEqual([["0", "1"], ["2"], ["3"]]);
});

const READY = {
  threads: [],
  view: { seen: [] },
  preferences: {},
  session: { isBusy: false },
  version: "0.3.0",
};

const READY_TEXT = `event: ready\ndata: ${JSON.stringify(READY)}\n\n`;

async function readAll(stream: ReadableStream<string>): Promise<string> {
  let text = "";
  for await (const chunk of stream) text += chunk;
  return text;
}

test("Given a page that follows the stream, when an event is told and the page leaves, then the stream holds ready, then the event, and ends", async () => {
  const relay = new Relay();
  const leave = new AbortController();
  const stream = relay.stream(leave.signal, READY);
  relay.tell("changed", { path: "a.md" });
  leave.abort();
  expect(await readAll(stream)).toBe(`${READY_TEXT}event: changed\ndata: {"path":"a.md"}\n\n`);
});

test("Given a page that has left the stream, when an event is told, then nothing reaches it", async () => {
  const relay = new Relay();
  const leave = new AbortController();
  const stream = relay.stream(leave.signal, READY);
  leave.abort();
  relay.tell("changed", { path: "a.md" });
  expect(await readAll(stream)).toBe(READY_TEXT);
});

test("Given a page that follows the stream with nothing told, when 10 seconds pass, then a keep-alive comment reaches it", async () => {
  const relay = new Relay();
  const leave = new AbortController();
  jest.useFakeTimers();
  const stream = relay.stream(leave.signal, READY);
  jest.advanceTimersByTime(10_000);
  jest.useRealTimers();
  leave.abort();
  expect(await readAll(stream)).toBe(`${READY_TEXT}: keep-alive\n\n`);
});
