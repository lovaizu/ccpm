import { asked, reply, settle } from "../browser";
import { expect, test } from "bun:test";
import { abandon, ask } from "../../../../src/state/commands";
import { rejected } from "../../thrown";

test("Given a page whose stream hasn't stood yet, when a command is asked, then it waits and goes nowhere, and fails with why once the link is given up", async () => {
  asked.length = 0;
  reply("POST /api/commands, tree");
  const result = ask("tree", {});
  await settle();
  const before = asked.length;
  abandon("spot: this URL has no token.");
  expect([before, await rejected(result)]).toEqual([
    0,
    { type: Error, message: "spot: this URL has no token." },
  ]);
});
