import { asked, commandIdAt, dataOf, reply, replyHeldBefore, settle } from "../browser";
import { expect, test } from "bun:test";
import { flush, snapshot } from "solid-js";
import * as v from "valibot";
import { ask, link, settle as settleResult } from "../../../../src/state/commands";
import { countsByPath, threadsOn } from "../../../../src/state/feedback";
import { hearChanges } from "../../../../src/state/files";
import { connect, session, upkeep } from "../../../../src/state/session";

test("Given the stream of the server's events, when each comes, then the page takes the session, the change, and the resolve", async () => {
  reply("GET /api/events");
  const events = dataOf("GET /api/events");
  const changed: string[] = [];
  const stopHearing = hearChanges((path) => changed.push(path));
  const stop = connect();
  await settle();
  flush();
  const shown = [session(), changed, [...countsByPath(false)], link()];
  stop();
  stopHearing();
  expect<unknown>(shown).toEqual([events[6], ["README.md"], [], "open"]);
});

test("Given the stream paused before the thread's resolve, when the thread's events have come, then the page holds the thread as last told", async () => {
  const resume = replyHeldBefore("GET /api/events", "resolved");
  const events = dataOf("GET /api/events");
  const stop = connect();
  await settle();
  flush();
  const shown = threadsOn("README.md", false).map((thread) => snapshot(thread));
  resume();
  stop();
  expect<unknown>(shown).toEqual([events[5]]);
});

test("Given a command waiting for its result while the stream pauses before it, when the result comes, then the command gets it", async () => {
  const resume = replyHeldBefore("GET /api/events", "result");
  const told = v.parse(
    v.object({ id: v.string(), result: v.unknown() }),
    dataOf("GET /api/events")[2],
  );
  const stop = connect();
  await settle();
  reply("POST /api/commands, a comment");
  const result = ask("again", { exchange: told.id });
  await settle();
  resume();
  await settle();
  const got = await Promise.race([result, "still waiting"]);
  stop();
  expect(got).toEqual(told.result);
});

test("Given a command waiting for its result, when a part of it comes on the stream and then the result, then the command takes the part before it gets the result", async () => {
  const resume = replyHeldBefore("GET /api/events, a passage in parts", "part");
  const [, told] = v.parse(
    v.tuple([v.unknown(), v.object({ id: v.string(), part: v.unknown() }), v.unknown()]),
    dataOf("GET /api/events, a passage in parts"),
  );
  const stop = connect();
  await settle();
  reply("POST /api/commands, tree");
  const came: unknown[] = [];
  const result = ask("again", { exchange: told.id }, { onPart: (part) => came.push(part) });
  await settle();
  resume();
  came.push(await result);
  stop();
  expect(came).toEqual([told.part, {}]);
});

test("Given the link standing, when the page has Claude Code compact the conversation, then it sends compact and resolves once its result comes", async () => {
  reply("GET /api/events");
  const stop = connect();
  await settle();
  reply("POST /api/commands, tree");
  const done = upkeep("compact");
  await settle();
  settleResult(commandIdAt(0), { text: "" });
  await done;
  stop();
  expect(asked.filter((each) => each.path === "/api/commands").map((each) => each.body)).toEqual([
    '{"command":"compact","params":{}}',
  ]);
});
