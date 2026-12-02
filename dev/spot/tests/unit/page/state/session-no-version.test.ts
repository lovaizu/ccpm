import { replyChanged, settle } from "../browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { connect, link, version } from "../../../../src/state/session";

test("Given a ready event that names no version, when the page connects, then the link stands with no version", async () => {
  replyChanged("GET /api/events", "ready", {
    threads: [],
    view: { seen: [] },
    preferences: {},
    session: { isBusy: false },
  });
  const stop = connect();
  await settle();
  flush();
  const shown = [link(), version()];
  stop();
  expect(shown).toEqual(["open", undefined]);
});
