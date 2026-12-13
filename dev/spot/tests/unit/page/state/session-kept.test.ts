// Its own file, as the page reads the server's record of the view and the preferences only as it
// first links.
import { asked, readyIn, reply, settle } from "../browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { language } from "../../../../src/i18n/language";
import { link } from "../../../../src/state/commands";
import { threadsOn } from "../../../../src/state/feedback";
import { widthPxOf } from "../../../../src/state/preferences";
import { connect, session, version } from "../../../../src/state/session";
import { keptView } from "../../../../src/state/view";

test("Given the stream of a server that kept the work, when the page connects, then it stands where the user stood, the message seen of a thread gone forgotten, with their preferences, the threads, the session and spot's version, and the link stands", async () => {
  reply("GET /api/events, with work kept, then 10 seconds with nothing told");
  const stop = connect();
  await settle();
  flush();
  const ready = readyIn("GET /api/events, with work kept, then 10 seconds with nothing told");
  const shown = [
    link(),
    session(),
    version(),
    keptView(),
    language(),
    widthPxOf("lane"),
    threadsOn(ready.threads[0]?.path, false),
  ];
  stop();
  await settle();
  expect([
    shown,
    asked.map((each) => [each.method, each.path, each.headers["x-spot-token"] !== undefined]),
  ]).toEqual([
    ["open", ready.session, ready.version, { ...ready.view, seen: [] }, "ja", 320, ready.threads],
    [
      ["GET", "/api/events", true],
      ["PUT", "/api/view", true],
    ],
  ]);
});
