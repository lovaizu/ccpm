import {
  answerReadBadly,
  asked,
  bodyOf,
  dataOf,
  failAsStopped,
  refuseRead,
  reply,
  replyThenEnd,
  replyThenStop,
  TOKEN,
} from "../browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import * as v from "valibot";
import { makeClient, MissingToken, Refused, type ServerEvent } from "../../../../src/api/client";
import { Unshown } from "../../../../src/i18n/words";
import { app, setLanguage, t } from "../rig";
import { caught, rejected } from "../../thrown";

const REFUSED =
  "spot: the server rejected this page's token. Run /spot:up in Claude Code, then open the URL it shows.";
const NO_TOKEN =
  "spot: this URL has no token. Run /spot:up in Claude Code, then open the URL it shows.";

const ID = "2a3a4134-3756-4e58-affd-083f7b3fa585";

const client = () => app.client;

test("Given a command and its id, when the page sends it, then it posts the id, the command, and its parameters with the token as JSON", async () => {
  reply("POST /api/commands, a comment");
  await client().command(ID, { command: "comment", params: { comment: "Why?" } });
  expect(asked).toEqual([
    {
      method: "POST",
      path: "/api/commands",
      headers: { "x-spot-token": TOKEN, "content-type": "application/json" },
      body: '{"command":"comment","params":{"comment":"Why?"}}',
    },
  ]);
});

test.each([
  {
    given: "the server refuses the token",
    way: "POST /api/commands, no token",
    then: { type: Refused, message: REFUSED },
  },
  {
    given: "the server refuses the command",
    way: "POST /api/commands, refused",
    then: { type: Error, message: "spot: the server returned 400: spot: a command must be JSON" },
  },
] as const)(
  "Given $given, when the page sends a command, then it fails, saying why",
  async ({ way, then }) => {
    reply(way);
    expect(await rejected(client().command(ID, { command: "compact", params: {} }))).toEqual(then);
  },
);

test.each(["", TOKEN.slice(1)])(
  "Given the token %p, which the server couldn't have given, when the page asks, then it refuses as MissingToken and asks nothing",
  async (token) => {
    const bare = makeClient(token, t);
    expect([await rejected(bare.tree()), asked]).toEqual([
      { type: MissingToken, message: NO_TOKEN },
      [],
    ]);
  },
);

test.each([
  {
    read: "the repository's files",
    reply: "GET /api/tree",
    ask: () => client().tree(),
    path: "/api/tree",
    then: ["a.md", "a.txt", "deck.html"],
  },
  {
    read: "a file's lines",
    reply: "GET /api/file",
    ask: () => client().lines("docs/a b.md"),
    path: "/api/file?path=docs%2Fa+b.md",
    then: ["# Demo", "", "More."],
  },
  {
    read: "a file's diff",
    reply: "GET /api/diff",
    ask: () => client().diff("abc", "a.md"),
    path: "/api/diff?base=abc&path=a.md",
    then: {
      diff: "diff --git a/a.md b/a.md\nindex 0805455..d11d6e8 100644\n--- a/a.md\n+++ b/a.md\n@@ -1 +1,3 @@\n # Demo\n+\n+More.\n",
      sides: { old: "# Demo\n", new: "# Demo\n\nMore.\n" },
    },
  },
  {
    read: "an HTML file's address",
    reply: "GET /api/html, a page",
    ask: () => client().htmlAddress("docs/deck.html"),
    path: "/api/html?path=docs%2Fdeck.html",
    then: "/html/kdJx7LJ9SIZ9S3j1aU-L9F/deck.html",
  },
])(
  "Given $read, when the page asks for it, then it asks with the token and gives the answer",
  async ({ reply: name, ask, path, then }) => {
    reply(name);
    const answer = ask();
    expect<unknown>([await answer, asked]).toEqual([
      then,
      [{ method: "GET", path, headers: { "x-spot-token": TOKEN } }],
    ]);
  },
);

test("Given a read that the server refuses, when the page asks it, then it fails with the server's words alone", async () => {
  const answer = client().lines("a.bin");
  const why = refuseRead("GET /api/file, a binary file");
  expect(await rejected(answer)).toEqual({ type: Error, message: why });
});

test("Given an answer of another shape, when the page reads it, then it fails, saying what came", async () => {
  const read = client().tree();
  answerReadBadly({ address: "/" });
  const answer = await rejected(read);
  expect([answer?.type, answer?.message?.includes("not left out")]).toEqual([Error, true]);
});

test("Given an HTML file's address that the server gave, when the page asks for it, then it gives the address", async () => {
  reply("GET /api/html, a deck");
  expect(await client().htmlAddress("docs/deck.html")).toBe(
    v.parse(v.object({ address: v.string() }), JSON.parse(bodyOf("GET /api/html, a deck"))).address,
  );
});

test("Given the server refuses the token, when the page asks for an HTML file's address, then it refuses as Refused, saying to open the address again", async () => {
  reply("GET /api/html, no token");
  expect(await rejected(client().htmlAddress("docs/deck.html"))).toEqual({
    type: Refused,
    message: REFUSED,
  });
});

test("Given the server has stopped, when the page reads, then it fails, saying that the link to the session is gone", async () => {
  failAsStopped();
  const answer = await rejected(client().tree());
  expect([
    answer?.type,
    answer?.message?.startsWith("spot: disconnected from Claude Code."),
  ]).toEqual([Error, true]);
});

test("Given where the user stands, when the page has the server keep it, then it puts it as JSON with the token", async () => {
  reply("PUT /api/view");
  await client().keepView({ seen: [] });
  expect(asked).toEqual([
    {
      method: "PUT",
      path: "/api/view",
      headers: { "x-spot-token": TOKEN, "content-type": "application/json" },
      body: '{"seen":[]}',
    },
  ]);
});

test("Given a view that the server refuses, when the page keeps it and then another, then the first fails and the second still goes after it", async () => {
  reply("PUT /api/view, refused", "PUT /api/view");
  const first = client().keepView({ seen: [] });
  const second = client().keepView({ seen: ["a"] });
  expect([await rejected(first), await second, asked.map((each) => each.body)]).toEqual([
    {
      type: Error,
      message:
        'spot: the server returned 400: spot: a view\'s "seen" must be a list of the ids of messages',
    },
    undefined,
    ['{"seen":[]}', '{"seen":["a"]}'],
  ]);
});

test("Given a change of the preferences, when the page sends it, then it patches the change alone and gives all that the server then keeps", async () => {
  await client().changePreferences({ language: "ja" });
  const kept = await client().changePreferences({ lane: 300 });
  expect([kept, asked.map((each) => [each.method, each.body])]).toEqual([
    { language: "ja", lane: 300 },
    [
      ["PATCH", '{"language":"ja"}'],
      ["PATCH", '{"lane":300}'],
    ],
  ]);
});

test("Given the server keeps preferences that the page can't read, when it answers a change with them, then the change fails, saying why", async () => {
  // The double keeps what it's sent, and so answers with the scheme that no server keeps.
  const sepia = v.parse(v.object({ scheme: v.custom<"dark">(() => true) }), { scheme: "sepia" });
  const answer = await rejected(client().changePreferences(sepia));
  expect([answer?.type, answer?.message?.includes('not "sepia"')]).toEqual([Error, true]);
});

async function eventsUntil(count: number) {
  const leave = new AbortController();
  const read: ServerEvent[] = [];
  try {
    for await (const event of client().events(leave.signal)) {
      read.push(event);
      if (read.length === count) leave.abort();
    }
  } catch (error) {
    // The browser rejects the read once the page leaves the stream.
    if (!leave.signal.aborted) throw error;
  }
  return read;
}

const NAMES = [
  "ready",
  "thread",
  "result",
  "thread",
  "thread",
  "thread",
  "session",
  "changed",
  "result",
  "resolved",
];

test("Given the stream of the server's events, when the page follows it, then it gives each event by its name with its data, in order", async () => {
  reply("GET /api/events");
  const read = await eventsUntil(10);
  expect(read.map((each) => each.event)).toEqual(NAMES);
});

test("Given a stream with a keep-alive comment, when the page follows it, then the comment gives no event", async () => {
  replyThenStop("GET /api/events, with work kept, then 10 seconds with nothing told");
  const read: unknown[] = [];
  const failed = await rejected(
    (async () => {
      for await (const event of client().events(new AbortController().signal)) read.push(event);
    })(),
  );
  const [ready] = dataOf("GET /api/events, with work kept, then 10 seconds with nothing told");
  expect([read, failed]).toEqual([
    [{ event: "ready", data: ready }],
    { type: TypeError, message: "network error" },
  ]);
});

test("Given a stream that the server ends, when the page follows it, then it gives each event, then ends", async () => {
  replyThenEnd("GET /api/events");
  const read: string[] = [];
  for await (const { event } of client().events(new AbortController().signal)) read.push(event);
  expect(read).toEqual(NAMES);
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

test.each([
  {
    does: "resolves a thread",
    way: "DELETE /api/threads/id",
    ask: () => client().resolve("a b"),
    method: "DELETE",
    path: "/api/threads/a%20b",
    body: undefined,
  },
  {
    does: "stops a thread's work",
    way: "POST /api/threads/id/stop",
    ask: () => client().stop("a b"),
    method: "POST",
    path: "/api/threads/a%20b/stop",
    body: undefined,
  },
  {
    does: "decides a permission request",
    way: "POST /api/permissions",
    ask: () => client().permit("c1", "p1", "allow"),
    method: "POST",
    path: "/api/permissions",
    body: '{"id":"c1","request":"p1","decision":"allow"}',
  },
] as const)(
  "Given the server, when the page $does, then it asks with the token at its address",
  async ({ way, ask, method, path, body }) => {
    reply(way);
    await ask();
    expect(asked.map((each) => [each.method, each.path, each.body])).toEqual([
      [method, path, body],
    ]);
  },
);

test.each([
  {
    given: "no thread of the id",
    way: "DELETE /api/threads/id, none",
    ask: () => client().resolve("none"),
    then: "spot: the server returned 404: spot: no such thread on the page",
  },
  {
    given: "a permission request that ended",
    way: "POST /api/permissions, the request ended",
    ask: () => client().permit("c1", "p1", "deny"),
    then: "spot: the server returned 409: spot: the permission request has ended",
  },
  {
    given: "no work running in the thread",
    way: "POST /api/threads/id/stop, no work runs",
    ask: () => client().stop("t1"),
    then: "spot: the server returned 409: spot: no work of Claude Code's runs in the thread",
  },
] as const)(
  "Given $given, when the page asks, then it fails, naming the status and the server's answer",
  async ({ way, ask, then }) => {
    reply(way);
    expect(await rejected(ask())).toEqual({ type: Error, message: then });
  },
);

test("Given an image of the repository, when the page asks for it, then it asks its path, each part encoded, with the token, and gives the image", async () => {
  reply("GET /api/images, an SVG");
  const image = await client().image("docs/a b.svg");
  expect([await image.text(), asked]).toEqual([
    bodyOf("GET /api/images, an SVG"),
    [{ method: "GET", path: "/api/images/docs/a%20b.svg", headers: { "x-spot-token": TOKEN } }],
  ]);
});

test.each([
  {
    given: "a token the server refuses",
    answer: () => reply("GET /api/images, no token"),
    english: "the server rejected this page's token",
    japanese: "サーバーがこのページのトークンを拒否しました",
  },
  {
    given: "an image outside the repository",
    answer: () => reply("GET /api/images, outside"),
    english: "the file is outside the repository",
    japanese: "リポジトリの外のファイルです",
  },
  {
    given: "no such image",
    answer: () => reply("GET /api/images, missing"),
    english: "no such file in the repository",
    japanese: "リポジトリにこのファイルがありません",
  },
  {
    given: "a file of another kind",
    answer: () => reply("GET /api/images, not an image"),
    english: "not an SVG, PNG, JPEG, GIF, or WebP file",
    japanese: "SVG・PNG・JPEG・GIF・WebP のファイルではありません",
  },
  {
    given: "a server that fails on the image",
    answer: () => reply("GET /api/images, a path through a file"),
    english: "the server returned 500",
    japanese: "サーバーが 500 を返しました",
  },
  {
    given: "a server that has stopped",
    answer: failAsStopped,
    english: "can't reach spot's server",
    japanese: "spot のサーバーに接続できません",
  },
])(
  "Given $given, when the page asks for the image, then it can't show it, saying why in the language in use",
  async ({ answer, english, japanese }) => {
    answer();
    const unshown = v.parse(v.instance(Unshown), await caught(client().image("a.png")));
    const inEnglish = unshown.why();
    setLanguage("ja");
    flush();
    expect([inEnglish, unshown.why()]).toEqual([english, japanese]);
  },
);
