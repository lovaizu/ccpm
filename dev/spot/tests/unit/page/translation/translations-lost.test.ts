import { loseLink, open, setLanguage, translationOfFile } from "../rig";
import { notices, replyTimes, settle } from "../browser";
import { expect, test } from "bun:test";

const LOST =
  "spot: disconnected from Claude Code. The page reconnects once spot's server runs again, as after claude --resume. To reconnect now: Run /spot:up in Claude Code, then open the URL it shows.";

test("Given two files waiting for their translation, when the link to the session ends, then each stays as written, with nothing on its way, and the user is told once that the link ended", async () => {
  setLanguage("en");
  open();
  const text = "リンクが切れます。";
  const files = ["a.ts", "b.ts"].map((path) =>
    translationOfFile({ path, form: "source", blocks: [{ id: 1, text }] }),
  );
  replyTimes("POST /api/commands, tree", 4);
  await settle();
  loseLink(LOST);
  await settle();
  expect([files.map((file) => [file?.of(text), file?.isComing()]), await notices()]).toEqual([
    [
      [undefined, false],
      [undefined, false],
    ],
    [{ type: "error", title: LOST }],
  ]);
});
