import { asked, bodyOf, reply, settle } from "../browser";
import { expect, test } from "bun:test";
import { abandon, ask, open, settle as settleResult } from "../../../../src/state/commands";
import { rejected } from "../../thrown";

const COMMENT = JSON.parse(bodyOf("POST /api/commands, a comment")).id as string;
const TREE = JSON.parse(bodyOf("POST /api/commands, tree")).id as string;

test("Given the stream standing, when a command's result comes, then ask gives it, after telling onSent the command's id", async () => {
  open();
  reply("POST /api/commands, a comment");
  const sent: string[] = [];
  const result = ask("comment", { path: "README.md" }, (id) => sent.push(id));
  await settle();
  settleResult(COMMENT, { submitted: true });
  expect([await result, sent]).toEqual([{ submitted: true }, [COMMENT]]);
});

test("Given the stream standing, when a command's result is a refusal, then ask fails with spot's message", async () => {
  open();
  reply("POST /api/commands, tree");
  const result = ask("tree", {});
  await settle();
  settleResult(TREE, { error: "spot: tree: git can't list the files" });
  expect(await rejected(result)).toEqual({
    type: Error,
    message: "spot: tree: git can't list the files",
  });
});

test("Given a result of a command that this page didn't send, when it comes, then nothing waits for it and it's left alone", () => {
  open();
  expect(settleResult("someone-else", { submitted: true })).toBeUndefined();
});

test("Given a command waiting for its result, when the link to the session ends, then it fails with why, and so does each command until the stream stands again", async () => {
  open();
  reply("POST /api/commands, a comment");
  const waiting = ask("comment", {});
  await settle();
  abandon("spot: disconnected");
  const later = ask("tree", {});
  expect([await rejected(waiting), await rejected(later)]).toEqual([
    { type: Error, message: "spot: disconnected" },
    { type: Error, message: "spot: disconnected" },
  ]);
});

test("Given the link ended while a command went to the server, when the server gives its id, then it fails with why", async () => {
  open();
  reply("POST /api/commands, a comment");
  const result = ask("comment", {}, () => abandon("spot: disconnected"));
  expect(await rejected(result)).toEqual({ type: Error, message: "spot: disconnected" });
});

test("Given the link ended, when the stream stands again, then commands go to the server again", async () => {
  abandon("spot: disconnected");
  open();
  asked.length = 0;
  reply("POST /api/commands, tree");
  void ask("tree", {}).catch(() => undefined);
  await settle();
  expect(asked.map((each) => each.path)).toEqual(["/api/commands"]);
});
