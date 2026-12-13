import { notices, replyChanged, replyRenamed, settle } from "../browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { link } from "../../../../src/state/commands";
import { connect } from "../../../../src/state/session";

async function followWith(event: string, data: unknown) {
  replyChanged("GET /api/events", event, data);
  return follow();
}

async function follow() {
  const stop = connect();
  await settle();
  flush();
  const shown = { link: link(), notice: (await notices()).at(-1) };
  stop();
  return shown;
}

test("Given a session event that the page can't read, when it comes, then the link ends and the user is told why", async () => {
  expect(await followWith("session", { branch: "main" })).toEqual({
    link: "lost",
    notice: {
      type: "error",
      title:
        'spot: the server sent a session that the page can\'t read: a session must be a JSON object whose "isBusy" is true or false, not left out',
    },
  });
});

test("Given a resolved event with no id, when it comes, then the link ends and the user is told the id is left out", async () => {
  expect(await followWith("resolved", {})).toEqual({
    link: "lost",
    notice: { type: "error", title: 'spot: the event resolved\'s "id" must be text, not left out' },
  });
});

test("Given a changed event that is no object, when it comes, then the link ends and the user is told what came", async () => {
  expect(await followWith("changed", "a.md")).toEqual({
    link: "lost",
    notice: { type: "error", title: 'spot: the event changed must be a JSON object, not "a.md"' },
  });
});

test("Given an event whose name the page doesn't know, when it comes, then the link ends and the user is told to reload the page", async () => {
  replyRenamed("GET /api/events", "changed", "moved");
  expect(await follow()).toEqual({
    link: "lost",
    notice: {
      type: "error",
      title: "spot: the server sent the event moved, which this page doesn't know. Reload the page",
    },
  });
});
