import { expect, jest, test } from "bun:test";
import { Stream } from "../../../../../../plugins/spot/server/handlers/stream";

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
  const stream = new Stream();
  const leave = new AbortController();
  const open = stream.open(leave.signal, READY);
  stream.tell("changed", { path: "a.md" });
  leave.abort();
  expect(await readAll(open)).toBe(`${READY_TEXT}event: changed\ndata: {"path":"a.md"}\n\n`);
});

test("Given a page that has left the stream, when an event is told, then nothing reaches it", async () => {
  const stream = new Stream();
  const leave = new AbortController();
  const open = stream.open(leave.signal, READY);
  leave.abort();
  stream.tell("changed", { path: "a.md" });
  expect(await readAll(open)).toBe(READY_TEXT);
});

test("Given a page that follows the stream with nothing told, when 10 seconds pass, then a keep-alive comment reaches it, as proxies and browsers cut a stream that stays silent", async () => {
  const stream = new Stream();
  const leave = new AbortController();
  jest.useFakeTimers();
  const open = stream.open(leave.signal, READY);
  jest.advanceTimersByTime(10_000);
  jest.useRealTimers();
  leave.abort();
  expect(await readAll(open)).toBe(`${READY_TEXT}: keep-alive\n\n`);
});
