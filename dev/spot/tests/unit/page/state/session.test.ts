import { asked, commandIdAt, dataOf, reply, settle } from "../browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { link, settle as settleResult } from "../../../../src/state/commands";
import { countsByPath } from "../../../../src/state/feedback";
import { hearChanges } from "../../../../src/state/files";
import { connect, session, upkeep } from "../../../../src/state/session";

test("Given the stream of the server's events, when each comes, then the page takes the thread, the result, the session, the change, and the resolve", async () => {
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
  expect(shown).toEqual([events[6], ["README.md"], [], "open"]);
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
