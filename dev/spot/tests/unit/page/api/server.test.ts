import {
  asked,
  bodyOf,
  dataOf,
  failAsStopped,
  idOf,
  reply,
  replyThenEnd,
  replyThenStop,
  TOKEN,
} from "../browser";
import { expect, test } from "bun:test";
import {
  answerChoice,
  answerPermission,
  events,
  fetchImage,
  htmlAddressOf,
  isObject,
  keep,
  Refused,
  resolveThread,
  send,
  stopThread,
} from "../../../../src/api/server";
import { MissingToken } from "../../../../src/api/token";
import { rejected } from "../../thrown";

const REFUSED =
  "spot: the server rejected this page's token. Run /spot:up in Claude Code, then open the URL it shows.";

test("Given a command, when the page sends it, then it posts the command and its parameters with the token as JSON and gives the id the server gave", async () => {
  reply("POST /api/commands, a comment");
  const id = await send("comment", { path: "README.md", start: 1, end: 1, comment: "Why?" });
  expect([id, asked]).toEqual([
    idOf("POST /api/commands, a comment"),
    [
      {
        method: "POST",
        path: "/api/commands",
        headers: { "x-spot-token": TOKEN, "content-type": "application/json" },
        body: '{"command":"comment","params":{"path":"README.md","start":1,"end":1,"comment":"Why?"}}',
      },
    ],
  ]);
});

test("Given the server refuses the token, when the page sends a command, then it refuses as Refused, saying to open the address again", async () => {
  reply("POST /api/commands, no token");
  expect(await rejected(send("tree", {}))).toEqual({ type: Refused, message: REFUSED });
});

test("Given the server refuses the command, when the page sends it, then it fails, naming the status and the server's answer", async () => {
  reply("POST /api/commands, refused");
  expect(await rejected(send("tree", {}))).toEqual({
    type: Error,
    message: "spot: the server returned 400: spot: a command must be JSON",
  });
});

test("Given an address with no token, when the page sends a command, then it refuses as MissingToken and asks nothing", async () => {
  const hash = location.hash;
  location.hash = "";
  const thrown = await rejected(send("tree", {}));
  location.hash = hash;
  expect([thrown?.type, asked]).toEqual([MissingToken, []]);
});

test("Given a thread on the page, when the page resolves it, then it deletes the thread at its address, its id encoded", async () => {
  reply("DELETE /api/threads/id");
  await resolveThread("a b");
  expect(asked).toEqual([
    { method: "DELETE", path: "/api/threads/a%20b", headers: { "x-spot-token": TOKEN } },
  ]);
});

test("Given no thread of the id, when the page resolves it, then it fails, naming the status and the server's answer", async () => {
  reply("DELETE /api/threads/id, none");
  expect(await rejected(resolveThread("none"))).toEqual({
    type: Error,
    message: "spot: the server returned 404: spot: no such thread on the page",
  });
});

test("Given an image of the repository, when the page fetches it, then it asks its path, each part encoded, with the token, and gives the server's answer as it came", async () => {
  reply("GET /api/images, an SVG");
  const response = await fetchImage("docs/a b.svg");
  expect([
    asked,
    response.status,
    response.headers.get("content-type"),
    await response.text(),
  ]).toEqual([
    [{ method: "GET", path: "/api/images/docs/a%20b.svg", headers: { "x-spot-token": TOKEN } }],
    200,
    "image/svg+xml",
    bodyOf("GET /api/images, an SVG"),
  ]);
});

test("Given an HTML file of the repository, when the page asks for its address, then it asks by the file's path in the query, with the token, and gives the address that the server gave", async () => {
  reply("GET /api/html, a deck");
  const address = await htmlAddressOf("docs/deck.html");
  expect([address, asked]).toEqual([
    JSON.parse(bodyOf("GET /api/html, a deck")).address,
    [
      {
        method: "GET",
        path: "/api/html?path=docs%2Fdeck.html",
        headers: { "x-spot-token": TOKEN },
      },
    ],
  ]);
});

test("Given the server refuses the token, when the page asks for an HTML file's address, then it refuses as Refused, saying to open the address again", async () => {
  reply("GET /api/html, no token");
  expect(await rejected(htmlAddressOf("docs/deck.html"))).toEqual({
    type: Refused,
    message: REFUSED,
  });
});

test("Given where the user stands, when the page has the server keep it, then it puts the value as JSON with the token", async () => {
  reply("PUT /api/view");
  await keep("/api/view", { seen: [] });
  expect(asked).toEqual([
    {
      method: "PUT",
      path: "/api/view",
      headers: { "x-spot-token": TOKEN, "content-type": "application/json" },
      body: '{"seen":[]}',
    },
  ]);
});

test("Given a value the server refuses, when the page keeps it and then another, then the first fails and the second still goes after it", async () => {
  reply("PUT /api/view, refused", "PUT /api/view");
  const first = keep("/api/view", {});
  const second = keep("/api/view", { seen: ["a"] });
  expect([await rejected(first), await second, asked.map((each) => each.body)]).toEqual([
    {
      type: Error,
      message:
        'spot: the server returned 400: spot: a view\'s "seen" must be a list of the ids of comments and replies',
    },
    undefined,
    ["{}", '{"seen":["a"]}'],
  ]);
});

test("Given an object, a list and null, when the page asks which is an object, then the object alone is", () => {
  expect([isObject({}), isObject([]), isObject(null)]).toEqual([true, false, false]);
});

// The events that the stream gives until the page leaves it, after `count` of them.
async function eventsUntil(count: number) {
  const leave = new AbortController();
  const read: unknown[] = [];
  try {
    for await (const event of events(leave.signal)) {
      read.push(event);
      if (read.length === count) leave.abort();
    }
  } catch (error) {
    // The browser rejects the read once the page leaves the stream.
    if (!leave.signal.aborted) throw error;
  }
  return read;
}

test("Given the stream of the server's events, when the page follows it, then it gives each event by its name with its data, in order", async () => {
  reply("GET /api/events");
  const read = (await eventsUntil(8)) as { event: string }[];
  expect(read.map((each) => each.event)).toEqual([
    "ready",
    "thread",
    "result",
    "thread",
    "session",
    "changed",
    "result",
    "resolved",
  ]);
});

test("Given a stream with a keep-alive comment, when the page follows it, then the comment gives no event", async () => {
  replyThenStop("GET /api/events, with work kept, then 10 seconds with nothing told");
  const read: unknown[] = [];
  const thrown = await rejected(
    (async () => {
      for await (const event of events(new AbortController().signal)) read.push(event);
    })(),
  );
  const [ready] = dataOf("GET /api/events, with work kept, then 10 seconds with nothing told");
  expect([read, thrown]).toEqual([
    [{ event: "ready", data: ready }],
    { type: TypeError, message: "network error" },
  ]);
});

test("Given a stream that the server ends, when the page follows it, then it gives each event, then ends", async () => {
  replyThenEnd("GET /api/events");
  const read: string[] = [];
  for await (const { event } of events(new AbortController().signal)) read.push(event);
  expect(read).toEqual([
    "ready",
    "thread",
    "result",
    "thread",
    "session",
    "changed",
    "result",
    "resolved",
  ]);
});

test("Given the server refuses the stream for another reason, when the page follows it, then it fails, naming the status and the answer", async () => {
  reply("GET /api/events, refused for another reason");
  expect(await rejected(eventsUntil(1))).toEqual({
    type: Error,
    message: `spot: the server returned 403: ${bodyOf("GET /api/events, refused for another reason")}`,
  });
});

test("Given the server has stopped, when the page follows the stream, then it fails as the browser does", async () => {
  failAsStopped();
  expect(await rejected(eventsUntil(1))).toEqual({ type: TypeError, message: "Failed to fetch" });
});

test("Given an open card, when the page answers it, then it posts the comment's id and the answers with the token as JSON", async () => {
  reply("POST /api/choices");
  await answerChoice("c1", { "Which color do you prefer?": "Blue" });
  expect(asked).toEqual([
    {
      method: "POST",
      path: "/api/choices",
      headers: { "x-spot-token": TOKEN, "content-type": "application/json" },
      body: '{"id":"c1","answers":{"Which color do you prefer?":"Blue"}}',
    },
  ]);
});

test("Given a card that took an answer already, when the page answers it, then it fails, naming the status and the server's answer", async () => {
  reply("POST /api/choices, the card took an answer");
  expect(await rejected(answerChoice("c1", { "Which color do you prefer?": "Blue" }))).toEqual({
    type: Error,
    message: "spot: the server returned 409: spot: the card has ended, or already took an answer",
  });
});

test("Given an open permission request, when the page decides it, then it posts the comment's id, the request, and the decision with the token as JSON", async () => {
  reply("POST /api/permissions");
  await answerPermission("c1", "p1", "allow");
  expect(asked).toEqual([
    {
      method: "POST",
      path: "/api/permissions",
      headers: { "x-spot-token": TOKEN, "content-type": "application/json" },
      body: '{"id":"c1","request":"p1","decision":"allow"}',
    },
  ]);
});

test("Given a permission request that ended, when the page decides it, then it fails, naming the status and the server's answer", async () => {
  reply("POST /api/permissions, the request ended");
  expect(await rejected(answerPermission("c1", "p1", "deny"))).toEqual({
    type: Error,
    message: "spot: the server returned 409: spot: the permission request has ended",
  });
});

test("Given a thread whose work runs, when the page stops it, then it posts to the thread's stop with the token, its id encoded", async () => {
  reply("POST /api/threads/id/stop");
  await stopThread("a b");
  expect(asked).toEqual([
    { method: "POST", path: "/api/threads/a%20b/stop", headers: { "x-spot-token": TOKEN } },
  ]);
});

test("Given no work runs in the thread, when the page stops it, then it fails, naming the status and the server's answer", async () => {
  reply("POST /api/threads/id/stop, no work runs");
  expect(await rejected(stopThread("t1"))).toEqual({
    type: Error,
    message: "spot: the server returned 409: spot: no work of Claude Code's runs in the thread",
  });
});
