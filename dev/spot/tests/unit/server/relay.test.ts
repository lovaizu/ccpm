import { expect, jest, test } from "bun:test";
import { WrongMessage } from "../../../../../plugins/spot/server/message";
import {
  askedOf,
  choiceEndOf,
  chosenOf,
  commandOf,
  deferredOf,
  endingOf,
  handoffOf,
  interimOf,
  isRefusal,
  objectOf,
  permissionAskedOf,
  permissionEndOf,
  permittedOf,
  passedOf,
  progressOf,
  Relay,
  resultOf,
  resumedOf,
} from "../../../../../plugins/spot/server/relay";
import { thrown } from "../thrown";

test("Given a JSON object, when objectOf reads it, then it gives the object", () => {
  expect(objectOf('{"a":1}', "a view")).toEqual({ a: 1 });
});

test("Given text that isn't JSON, when objectOf reads it, then it refuses, naming what must be JSON", () => {
  expect(thrown(() => objectOf("{", "a view"))).toEqual({
    type: WrongMessage,
    message: "a view must be JSON",
  });
});

test("Given a JSON list, when objectOf reads it, then it refuses, naming what must be an object", () => {
  expect(thrown(() => objectOf("[]", "a view"))).toEqual({
    type: WrongMessage,
    message: "a view must be a JSON object",
  });
});

test("Given a command of lowercase letters and hyphens with its parameters, when commandOf reads it, then it gives both alone", () => {
  expect(commandOf('{"command":"keys-read","params":{"a":1},"x":2}')).toEqual({
    command: "keys-read",
    params: { a: 1 },
  });
});

const NAME = 'a command\'s "command" must be a name of lowercase letters and hyphens';

test("Given a command named in capitals, when commandOf reads it, then it refuses, naming the name's form", () => {
  expect(thrown(() => commandOf('{"command":"Tree","params":{}}'))).toEqual({
    type: WrongMessage,
    message: NAME,
  });
});

test("Given a command whose name is no text, when commandOf reads it, then it refuses, naming the name's form", () => {
  expect(thrown(() => commandOf('{"command":1,"params":{}}'))).toEqual({
    type: WrongMessage,
    message: NAME,
  });
});

test("Given a command with no parameters, when commandOf reads it, then it refuses, naming the parameters", () => {
  expect(thrown(() => commandOf('{"command":"tree"}'))).toEqual({
    type: WrongMessage,
    message: 'a command\'s "params" must be a JSON object',
  });
});

test("Given a result of any value under an id, when resultOf reads it, then it gives the id and the value", () => {
  expect(resultOf('{"id":"c1","result":{"paths":["a"]}}')).toEqual({
    id: "c1",
    result: { paths: ["a"] },
  });
});

test("Given a result whose id is a number, when resultOf reads it, then it refuses, naming the id", () => {
  expect(thrown(() => resultOf('{"id":1,"result":1}'))).toEqual({
    type: WrongMessage,
    message: "a result's \"id\" must be a command's id",
  });
});

test("Given an answer, when endingOf reads it, then it gives the id and the answer", () => {
  expect(endingOf('{"id":"c1","answer":"Done."}')).toEqual({
    id: "c1",
    ending: { answer: "Done." },
  });
});

test("Given an interrupted turn, when endingOf reads it, then it gives the id and interrupted", () => {
  expect(endingOf('{"id":"c1","interrupted":true}')).toEqual({
    id: "c1",
    ending: { interrupted: true },
  });
});

test("Given a failure with spaces at its ends, when endingOf reads it, then it gives the id and why it failed without them", () => {
  expect(endingOf('{"id":"c1","failed":" spot: it failed. "}')).toEqual({
    id: "c1",
    ending: { failed: "spot: it failed." },
  });
});

const ENDING =
  'an answer must hold one of "answer", the text of Claude Code\'s answer, "interrupted": true, or "failed", the text of why the work failed';

test("Given a failure of spaces alone, when endingOf reads it, then it refuses, naming the three forms", () => {
  expect(thrown(() => endingOf('{"id":"c1","failed":" "}'))).toEqual({
    type: WrongMessage,
    message: ENDING,
  });
});

test("Given a failure that is no text, when endingOf reads it, then it refuses, naming the three forms", () => {
  expect(thrown(() => endingOf('{"id":"c1","failed":true}'))).toEqual({
    type: WrongMessage,
    message: ENDING,
  });
});

test("Given an answer that is no text, when endingOf reads it, then it refuses, naming the three forms", () => {
  expect(thrown(() => endingOf('{"id":"c1","answer":1}'))).toEqual({
    type: WrongMessage,
    message: ENDING,
  });
});

test("Given neither an answer, interrupted, nor a failure, when endingOf reads it, then it refuses, naming the three forms", () => {
  expect(thrown(() => endingOf('{"id":"c1"}'))).toEqual({
    type: WrongMessage,
    message: ENDING,
  });
});

test("Given both an answer and a failure, when endingOf reads them, then it refuses, naming the three forms", () => {
  expect(thrown(() => endingOf('{"id":"c1","answer":"a","failed":"b"}'))).toEqual({
    type: WrongMessage,
    message: ENDING,
  });
});

test("Given both an answer and interrupted, when endingOf reads them, then it refuses, naming the three forms", () => {
  expect(thrown(() => endingOf('{"id":"c1","answer":"a","interrupted":true}'))).toEqual({
    type: WrongMessage,
    message: ENDING,
  });
});

test("Given interrupted as false, when endingOf reads it, then it refuses, naming the three forms", () => {
  expect(thrown(() => endingOf('{"id":"c1","interrupted":false}'))).toEqual({
    type: WrongMessage,
    message: ENDING,
  });
});

test("Given an answer with no id, when endingOf reads it, then it refuses, naming the id", () => {
  expect(thrown(() => endingOf('{"answer":"a"}'))).toEqual({
    type: WrongMessage,
    message: "an answer's \"id\" must be a command's id",
  });
});

test("Given the step waiting, when progressOf reads it, then it gives the id and waiting", () => {
  expect(progressOf('{"id":"c1","progress":"waiting"}')).toEqual({ id: "c1", progress: "waiting" });
});

test("Given the step running, when progressOf reads it, then it gives the id and running", () => {
  expect(progressOf('{"id":"c1","progress":"running"}')).toEqual({ id: "c1", progress: "running" });
});

test("Given the step taken, when progressOf reads it, then it refuses, naming the mod's two steps", () => {
  expect(thrown(() => progressOf('{"id":"c1","progress":"taken"}'))).toEqual({
    type: WrongMessage,
    message: 'a step\'s "progress" must be "waiting" or "running"',
  });
});

test("Given a quick word with spaces at its ends, when interimOf reads it, then it gives the id and the word without them", () => {
  expect(interimOf('{"id":"c1","interim":"  Busy.\\n"}')).toEqual({ id: "c1", interim: "Busy." });
});

test("Given a quick word of spaces alone, when interimOf reads it, then it refuses, naming its text", () => {
  expect(thrown(() => interimOf('{"id":"c1","interim":"  "}'))).toEqual({
    type: WrongMessage,
    message: 'a quick word\'s "interim" must be its text',
  });
});

test("Given a quick word that is no text, when interimOf reads it, then it refuses, naming its text", () => {
  expect(thrown(() => interimOf('{"id":"c1","interim":1}'))).toEqual({
    type: WrongMessage,
    message: 'a quick word\'s "interim" must be its text',
  });
});

test("Given a resumption of a command's id, when resumedOf reads it, then it gives the id", () => {
  expect(resumedOf('{"id":"c1"}')).toEqual({ id: "c1" });
});

test("Given a resumption whose id isn't text, when resumedOf reads it, then it refuses, naming the id", () => {
  expect(thrown(() => resumedOf('{"id":1}'))).toEqual({
    type: WrongMessage,
    message: "a resumption's \"id\" must be a command's id",
  });
});

test("Given a deferral of a command's id, when deferredOf reads it, then it gives the id", () => {
  expect(deferredOf('{"id":"c1"}')).toEqual({ id: "c1" });
});

test("Given a deferral whose id isn't text, when deferredOf reads it, then it refuses, naming the id", () => {
  expect(thrown(() => deferredOf('{"id":1}'))).toEqual({
    type: WrongMessage,
    message: "a deferral's \"id\" must be a command's id",
  });
});

test("Given a passing on of a command's id, when passedOf reads it, then it gives the id", () => {
  expect(passedOf('{"id":"c1"}')).toEqual({ id: "c1" });
});

test("Given a passing on whose id isn't text, when passedOf reads it, then it refuses, naming the id", () => {
  expect(thrown(() => passedOf('{"id":1}'))).toEqual({
    type: WrongMessage,
    message: "a passing on's \"id\" must be a command's id",
  });
});

test("Given a handoff with spaces at its ends, when handoffOf reads it, then it gives the id and the note without them", () => {
  expect(handoffOf('{"id":"c1","handoff":" Handed on. "}')).toEqual({
    id: "c1",
    handoff: "Handed on.",
  });
});

test("Given a handoff of no text, when handoffOf reads it, then it refuses, naming its text", () => {
  expect(thrown(() => handoffOf('{"id":"c1","handoff":""}'))).toEqual({
    type: WrongMessage,
    message: 'a handoff\'s "handoff" must be the text that Claude Code handed the comment on with',
  });
});

const COLOR = {
  question: "Which color do you prefer?",
  header: "Color",
  options: [{ label: "Blue", description: "A cool, calm color." }],
  multiSelect: false,
};

test("Given a question under an id, when askedOf reads it, then it gives the id and the questions", () => {
  expect(askedOf(JSON.stringify({ id: "c1", questions: [COLOR] }))).toEqual({
    id: "c1",
    questions: [COLOR],
  });
});

test("Given a question with no id, when askedOf reads it, then it refuses, naming the id", () => {
  expect(thrown(() => askedOf(JSON.stringify({ questions: [COLOR] })))).toEqual({
    type: WrongMessage,
    message: "a question's \"id\" must be a command's id",
  });
});

// A card's id and its answers, as the mod and the page send them.
const ANSWERED = { id: "c1", answers: { [COLOR.question]: "Blue" } };

test("Given a card's end with answers, when choiceEndOf reads it, then it gives the id and the answers", () => {
  expect(choiceEndOf(JSON.stringify(ANSWERED))).toEqual(ANSWERED);
});

test("Given a card's end with no answers, when choiceEndOf reads it, then it gives the id alone", () => {
  expect(choiceEndOf(JSON.stringify({ id: "c1" }))).toEqual({ id: "c1" });
});

test("Given a card's end whose answers are a list, when choiceEndOf reads it, then it refuses, naming the answers' form", () => {
  expect(thrown(() => choiceEndOf(JSON.stringify({ id: "c1", answers: ["Blue"] })))).toEqual({
    type: WrongMessage,
    message:
      "an ended card's \"answers\" must be an object that maps each question's text to its answer's text",
  });
});

test("Given a page's answer to a card, when chosenOf reads it, then it gives the id and the answers", () => {
  expect(chosenOf(JSON.stringify(ANSWERED))).toEqual(ANSWERED);
});

test("Given a page's answer to a card with no answers, when chosenOf reads it, then it refuses, naming the answers' form", () => {
  expect(thrown(() => chosenOf(JSON.stringify({ id: "c1" })))).toEqual({
    type: WrongMessage,
    message:
      "a choice's \"answers\" must be an object that maps each question's text to its answer's text",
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
    { type: WrongMessage, message: ASKED_REFUSAL },
  );
});

test("Given a permission request whose input is text, when permissionAskedOf reads it, then it refuses, naming the request's form", () => {
  expect(
    thrown(() => permissionAskedOf(JSON.stringify({ id: "c1", ...ASKED, input: "touch" }))),
  ).toEqual({ type: WrongMessage, message: ASKED_REFUSAL });
});

test("Given a permission request with no id, when permissionAskedOf reads it, then it refuses, naming the id", () => {
  expect(thrown(() => permissionAskedOf(JSON.stringify(ASKED)))).toEqual({
    type: WrongMessage,
    message: "a permission request's \"id\" must be a command's id",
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
    message:
      'an ended permission request\'s "request" must be the id that the mod gave the request',
  });
});

test("Given the page's decision, when permittedOf reads it, then it gives the id, the request, and the decision", () => {
  const permitted = { id: "c1", request: "p1", decision: "deny" as const };
  expect(permittedOf(JSON.stringify(permitted))).toEqual(permitted);
});

test("Given the page's decision of ask, when permittedOf reads it, then it refuses, naming the decisions", () => {
  expect(
    thrown(() => permittedOf(JSON.stringify({ id: "c1", request: "p1", decision: "ask" }))),
  ).toEqual({ type: WrongMessage, message: 'a decision\'s "decision" must be "allow" or "deny"' });
});

test("Given an object whose error is text, when isRefusal reads it, then it is a refusal", () => {
  expect(isRefusal({ error: "no" })).toBe(true);
});

test("Given an object whose error is no text, when isRefusal reads it, then it is no refusal", () => {
  expect(isRefusal({ error: 1 })).toBe(false);
});

test("Given text, when isRefusal reads it, then it is no refusal", () => {
  expect(isRefusal("error")).toBe(false);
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

async function readAll(stream: ReadableStream<string>): Promise<string> {
  let text = "";
  for await (const chunk of stream) text += chunk;
  return text;
}

test("Given a page that follows the stream, when an event is told and the page leaves, then the stream holds ready, then the event, and ends", async () => {
  const relay = new Relay();
  const leave = new AbortController();
  const stream = relay.stream(leave.signal, { threads: [] });
  relay.tell("changed", { path: "a.md" });
  leave.abort();
  expect(await readAll(stream)).toBe(
    'event: ready\ndata: {"threads":[]}\n\nevent: changed\ndata: {"path":"a.md"}\n\n',
  );
});

test("Given a page that has left the stream, when an event is told, then nothing reaches it", async () => {
  const relay = new Relay();
  const leave = new AbortController();
  const stream = relay.stream(leave.signal, 1);
  leave.abort();
  relay.tell("changed", { path: "a.md" });
  expect(await readAll(stream)).toBe("event: ready\ndata: 1\n\n");
});

test("Given a page that follows the stream with nothing told, when 10 seconds pass, then a keep-alive comment reaches it", async () => {
  const relay = new Relay();
  const leave = new AbortController();
  jest.useFakeTimers();
  const stream = relay.stream(leave.signal, 1);
  jest.advanceTimersByTime(10_000);
  jest.useRealTimers();
  leave.abort();
  expect(await readAll(stream)).toBe("event: ready\ndata: 1\n\n: keep-alive\n\n");
});
