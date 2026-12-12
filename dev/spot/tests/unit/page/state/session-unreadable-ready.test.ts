import { asked, notices, replyChanged, settle } from "../browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { connect, link } from "../../../../src/state/session";

test("Given a ready event whose session the page can't read, when the page connects, then the link ends, the user is told why, and the page tries no more", async () => {
  replyChanged("GET /api/events", "ready", {
    threads: [],
    view: { seen: [] },
    preferences: {},
    session: { isBusy: "no" },
    version: "0.1.0",
  });
  const stop = connect();
  await settle();
  await Bun.sleep(2100);
  flush();
  const shown = [link(), (await notices()).at(-1), asked.length];
  stop();
  expect(shown).toEqual([
    "lost",
    {
      type: "error",
      title:
        'spot: the server sent a session that the page can\'t read: a session must be a JSON object whose "isBusy" is true or false, not "no"',
    },
    1,
  ]);
}, 10_000);
