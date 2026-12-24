import { notices, reply, replyThenStop, settle } from "../browser";
import { expect, test } from "bun:test";
import { setLanguage } from "../../../../src/i18n/language";
import { connect } from "../../../../src/state/session";
import { translationOfFile } from "../../../../src/state/translations";

const LOST =
  "spot: disconnected from Claude Code. The page reconnects once spot's server runs again, as after claude --resume. To reconnect now: Run /spot:up in Claude Code, then open the URL it shows.";

test("Given two files waiting for their translation, when the link to the session ends, then each stays as written, with nothing on its way, and the user is told once that the link ended", async () => {
  setLanguage("en");
  const text = "リンクが切れます。";
  const files = ["a.ts", "b.ts"].map((path) =>
    translationOfFile({ path, form: "source", blocks: [{ id: 1, text }] }),
  );
  replyThenStop("GET /api/events");
  reply("POST /api/commands, tree", "POST /api/commands, tree");
  const stop = connect();
  await settle();
  stop();
  expect([files.map((file) => [file?.of(text), file?.isComing()]), await notices()]).toEqual([
    [
      [undefined, false],
      [undefined, false],
    ],
    [{ type: "error", title: LOST }],
  ]);
});
