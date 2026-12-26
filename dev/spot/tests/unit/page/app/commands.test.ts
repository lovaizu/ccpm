import { asked, commandIdAt, reply, replyLate, settle } from "../browser";
import { expect, test } from "bun:test";
import { app } from "../rig";
import { rejected } from "../../thrown";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

test("Given a page whose stream hasn't stood yet, when a command is asked, then it waits and goes nowhere, and fails with why once the link is given up", async () => {
  reply("POST /api/commands, tree");
  const result = app.commands.ask({ command: "compact", params: {} });
  await settle();
  const before = asked.length;
  app.commands.abandon("spot: this URL has no token.");
  expect([before, await rejected(result)]).toEqual([
    0,
    { type: Error, message: "spot: this URL has no token." },
  ]);
});

test("Given the stream standing, when a command's result comes, then ask gives it, after telling onSent the command's id", async () => {
  app.commands.open();
  reply("POST /api/commands, a comment");
  const sent: string[] = [];
  const result = app.commands.ask(
    { command: "comment", params: { path: "README.md", comment: "Why?" } },
    { onSent: (id) => sent.push(id) },
  );
  await settle();
  app.commands.settle(commandIdAt(0), { submitted: true });
  expect([await result, sent]).toEqual([{ submitted: true }, [commandIdAt(0)]]);
});

test("Given the stream standing, when a command's result comes before the server answers the command, then ask gives it", async () => {
  app.commands.open();
  const answer = replyLate("POST /api/commands, tree");
  const result = app.commands.ask({ command: "compact", params: {} });
  await settle();
  app.commands.settle(commandIdAt(0), { paths: ["README.md"] });
  answer();
  expect(await result).toEqual({ paths: ["README.md"] });
});

test("Given the stream standing, when the page asks a command, then it sends it under a random UUID of its own", async () => {
  app.commands.open();
  reply("POST /api/commands, tree");
  void app.commands.ask({ command: "compact", params: {} }).catch(() => undefined);
  await settle();
  expect([UUID.test(commandIdAt(0)), asked[0]?.body]).toEqual([
    true,
    '{"command":"compact","params":{}}',
  ]);
});

test("Given a comment whose work failed, when the page sends it again, then it goes under the comment's id and ask gives the result under it", async () => {
  app.commands.open();
  const exchange = "2a3a4134-3756-4e58-affd-083f7b3fa585";
  reply("POST /api/commands, a comment");
  const result = app.commands.ask({ command: "again", params: { exchange } });
  await settle();
  app.commands.settle(exchange, { submitted: true });
  expect([await result, commandIdAt(0)]).toEqual([{ submitted: true }, exchange]);
});

test("Given the stream standing, when a command's result is a refusal, then ask fails with spot's message", async () => {
  app.commands.open();
  reply("POST /api/commands, tree");
  const result = app.commands.ask({ command: "compact", params: {} });
  await settle();
  app.commands.settle(commandIdAt(0), { error: "spot: tree: git can't list the files" });
  expect(await rejected(result)).toEqual({
    type: Error,
    message: "spot: tree: git can't list the files",
  });
});

test("Given a command whose result comes in parts, when they come, then onPart takes each before ask gives the result", async () => {
  app.commands.open();
  reply("POST /api/commands, tree");
  const parts: unknown[] = [];
  const result = app.commands.ask(
    { command: "compact", params: {} },
    { onPart: (part) => parts.push(part) },
  );
  await settle();
  app.commands.takePart(commandIdAt(0), ["one"]);
  app.commands.takePart(commandIdAt(0), ["two"]);
  const before = [...parts];
  app.commands.settle(commandIdAt(0), {});
  expect([before, await result]).toEqual([[["one"], ["two"]], {}]);
});

test("Given a part that the command can't read, when it comes, then ask fails with why, and what comes later is left alone", async () => {
  app.commands.open();
  reply("POST /api/commands, tree");
  const parts: unknown[] = [];
  const onPart = (part: unknown) => {
    parts.push(part);
    throw new Error("no list of blocks");
  };
  const result = app.commands.ask({ command: "compact", params: {} }, { onPart });
  await settle();
  app.commands.takePart(commandIdAt(0), 1);
  app.commands.takePart(commandIdAt(0), 2);
  app.commands.settle(commandIdAt(0), {});
  expect([await rejected(result), parts]).toEqual([
    { type: Error, message: "no list of blocks" },
    [1],
  ]);
});

test("Given a part for a command that takes none, when it comes, then the command waits on for its result", async () => {
  app.commands.open();
  reply("POST /api/commands, tree");
  const result = app.commands.ask({ command: "compact", params: {} });
  await settle();
  app.commands.takePart(commandIdAt(0), ["one"]);
  app.commands.settle(commandIdAt(0), { paths: [] });
  expect(await result).toEqual({ paths: [] });
});

test("Given a result of a command that this page didn't send, when it comes, then nothing waits for it and it's left alone", () => {
  app.commands.open();
  expect(app.commands.settle("someone-else", { submitted: true })).toBeUndefined();
});

test("Given a command waiting for its result, when the link to the session ends, then it fails with why, and so does each command until the stream stands again", async () => {
  app.commands.open();
  reply("POST /api/commands, a comment");
  const waiting = app.commands.ask({
    command: "comment",
    params: { path: "README.md", comment: "Why?" },
  });
  await settle();
  app.commands.abandon("spot: disconnected");
  const later = app.commands.ask({ command: "compact", params: {} });
  expect([await rejected(waiting), await rejected(later)]).toEqual([
    { type: Error, message: "spot: disconnected" },
    { type: Error, message: "spot: disconnected" },
  ]);
});

test("Given the link ended while a command went to the server, when the server gives its id, then it fails with why", async () => {
  app.commands.open();
  reply("POST /api/commands, a comment");
  const result = app.commands.ask(
    { command: "comment", params: { path: "README.md", comment: "Why?" } },
    { onSent: () => app.commands.abandon("spot: disconnected") },
  );
  expect(await rejected(result)).toEqual({ type: Error, message: "spot: disconnected" });
});

test("Given the link ended, when the stream stands again, then commands go to the server again", async () => {
  app.commands.abandon("spot: disconnected");
  app.commands.open();
  asked.length = 0;
  reply("POST /api/commands, tree");
  void app.commands.ask({ command: "compact", params: {} }).catch(() => undefined);
  await settle();
  expect(asked.map((each) => each.path)).toEqual(["/api/commands"]);
});
