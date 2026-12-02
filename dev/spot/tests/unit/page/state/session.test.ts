import { asked, bodyOf, reply, settle } from "../browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { language } from "../../../../src/i18n/language";
import { settle as settleResult } from "../../../../src/state/commands";
import { countsByPath, threadsOn } from "../../../../src/state/feedback";
import { changesOf } from "../../../../src/state/files";
import { widthOf } from "../../../../src/state/preferences";
import { connect, link, session, upkeep, version } from "../../../../src/state/session";
import { keptView } from "../../../../src/state/view";

// The data of each event of the recorded stream `name`, in order.
function dataOf(name: Parameters<typeof bodyOf>[0]): any[] {
  return bodyOf(name)
    .split("\n\n")
    .filter((block) => block.startsWith("event: "))
    .map((block) => JSON.parse(block.split("\n")[1]?.slice(6) ?? ""));
}

test("Given the stream of a server that kept the work, when the page connects, then it stands where the user stood, the answer seen of a thread gone forgotten, with their preferences, the threads, the session and spot's version, and the link stands", async () => {
  reply("GET /api/events, with work kept, then 10 seconds with nothing told");
  const stop = connect();
  await settle();
  flush();
  const [ready] = dataOf("GET /api/events, with work kept, then 10 seconds with nothing told");
  const shown = [
    link(),
    session(),
    version(),
    keptView(),
    language(),
    widthOf("lane"),
    threadsOn(ready.threads[0].path),
  ];
  stop();
  await settle();
  expect([
    shown,
    asked.map((each) => [each.method, each.path, each.headers["x-spot-token"] !== undefined]),
  ]).toEqual([
    ["open", ready.session, "0.1.0", { ...ready.view, seen: [] }, "ja", 320, ready.threads],
    [
      ["GET", "/api/events", true],
      ["PUT", "/api/view", true],
    ],
  ]);
});

test("Given the stream of the server's events, when each comes, then the page takes the thread, the result, the session, the change, and the resolve", async () => {
  reply("GET /api/events");
  const events = dataOf("GET /api/events");
  const changed = changesOf("README.md");
  const stop = connect();
  await settle();
  flush();
  const shown = [session(), changesOf("README.md"), [...countsByPath()], link()];
  stop();
  expect(shown).toEqual([events[4], changed + 1, [], "open"]);
});

test("Given the link standing, when the page has Claude Code compact the conversation, then it sends compact and resolves once its result comes", async () => {
  reply("GET /api/events");
  const stop = connect();
  await settle();
  reply("POST /api/commands, tree");
  const done = upkeep("compact");
  await settle();
  settleResult(JSON.parse(bodyOf("POST /api/commands, tree")).id, { text: "" });
  await done;
  stop();
  expect(asked.filter((each) => each.path === "/api/commands").map((each) => each.body)).toEqual([
    '{"command":"compact","params":{}}',
  ]);
});
