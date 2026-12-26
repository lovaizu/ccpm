import { expect, jest, test } from "bun:test";
import { WrongMessage } from "../../../../../plugins/spot/contract/message";
import { commandOf, Relay } from "../../../../../plugins/spot/server/relay";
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
