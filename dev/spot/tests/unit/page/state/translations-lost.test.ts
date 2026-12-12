import { notices, reply, replyThenStop, settle } from "../browser";
import { expect, test } from "bun:test";
import { setLanguage } from "../../../../src/i18n/language";
import { connect } from "../../../../src/state/session";
import { translationOf } from "../../../../src/state/translations";

const LOST =
  "spot: disconnected from Claude Code. The page reconnects once spot's server runs again, as after claude --resume. To reconnect now: Run /spot:up in Claude Code, then open the URL it shows.";

test("Given two blocks waiting for their translation, when the link to the session ends, then each block stays as written, and the user is told once that the link ended", async () => {
  setLanguage("en");
  translationOf("リンクが切れます。", "markdown");
  translationOf("これも待ちます。", "markdown");
  replyThenStop("GET /api/events");
  reply("POST /api/commands, tree", "POST /api/commands, tree");
  const stop = connect();
  await settle();
  stop();
  expect([
    translationOf("リンクが切れます。", "markdown"),
    translationOf("これも待ちます。", "markdown"),
    await notices(),
  ]).toEqual([undefined, undefined, [{ type: "error", title: LOST }]]);
});
