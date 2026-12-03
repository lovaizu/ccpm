import { notices, replyChanged, settle } from "../browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { connect, link } from "../../../../src/state/session";

// The link and the last notice, once the page has followed the stream with `event` carrying `data`.
async function followWith(event: string, data: unknown) {
  replyChanged("GET /api/events", event, data);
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
        'spot: the server sent a session that the page can\'t read: a session must be a JSON object whose "isBusy" is true or false',
    },
  });
});

test("Given a resolved event with no id, when it comes, then the link ends and the user is told which field it lacks", async () => {
  expect(await followWith("resolved", {})).toEqual({
    link: "lost",
    notice: { type: "error", title: 'spot: the event resolved has no "id"' },
  });
});
