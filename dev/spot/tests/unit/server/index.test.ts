import { expect, test } from "bun:test";
import { mkdirSync, readFileSync, statSync, writeFileSync, existsSync } from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";
import { newRepository } from "../folders";
import { PLUGIN } from "../processes";
import { freePort, runServer, settingsFor, startServer, TOKEN, type Server } from "./server";

const VERSION = JSON.parse(
  readFileSync(join(PLUGIN, ".claude-plugin", "plugin.json"), "utf8"),
).version;
const INDEX = readFileSync(join(PLUGIN, "dist", "index.html"), "utf8");
const PAGE_HEADERS = {
  "content-security-policy":
    "default-src 'self'; img-src 'self' data: blob: https:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'",
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
};

async function answerOf(response: Response) {
  return { status: response.status, text: await response.text() };
}

// What the page's request gets, then what the mod's next pull gets, the server stopped after both.
async function askedThenPulled(
  server: Server,
  path: string,
  init: RequestInit,
): Promise<[{ status: number; text: string }, unknown]> {
  const answered = await answerOf(await server.ask(path, init));
  const pulled: unknown = await (await server.tell("/commands")).json();
  await server.stop();
  return [answered, pulled];
}

async function eventsOf(
  server: Server,
  count: number,
  act: () => Promise<unknown> = async () => {},
) {
  const leave = new AbortController();
  const response = await server.ask("/api/events", { signal: leave.signal });
  const reader = (response.body as ReadableStream<Uint8Array>).getReader();
  const decoder = new TextDecoder();
  let text = "";
  const read = async () => {
    while (text.split("\n\n").length - 1 < count)
      text += decoder.decode((await reader.read()).value, { stream: true });
  };
  // The first event, ready, comes before the act, so that what it tells reaches the stream.
  while (!text.includes("\n\n"))
    text += decoder.decode((await reader.read()).value, { stream: true });
  await act();
  await read();
  leave.abort();
  return text
    .split("\n\n")
    .filter((block) => block !== "")
    .map((block) => {
      const [event, data] = block.split("\n");
      return { event: event?.slice("event: ".length), data: JSON.parse(data?.slice(6) ?? "") };
    });
}

const json = (value: unknown) => ({ body: JSON.stringify(value) });

test("Given a repository with no work kept, when the server starts and the page follows its stream, then it prints ready with the page's address and the stream starts with no thread, no view, no preference, an idle session, and spot's version", async () => {
  const top = newRepository();
  const settings = settingsFor(freePort());
  const server = await startServer(top, settings);
  const events = await eventsOf(server, 1);
  const ended = await server.stop();
  expect([events, ended]).toEqual([
    [
      {
        event: "ready",
        data: {
          threads: [],
          view: { seen: [] },
          preferences: {},
          session: { isBusy: false },
          version: VERSION,
        },
      },
    ],
    { exitCode: 0, stdout: `ready http://127.0.0.1:${settings.SPOT_PORT}/\n`, stderr: "" },
  ]);
});

test("Given the work and the preferences that the last run kept, when the server starts, then the stream starts with them, each comment's step left out", async () => {
  const top = newRepository();
  const settings = settingsFor(freePort());
  const thread = {
    id: "t1",
    path: "a.md",
    exchanges: [{ id: "t1", comment: "Why?", progress: "running" }],
  };
  mkdirSync(join(top, ".spot"));
  writeFileSync(
    join(top, ".spot", "state.json"),
    JSON.stringify({ threads: [thread], view: { seen: ["t1"], picked: "a.md" } }),
  );
  mkdirSync(settings.SPOT_DATA as string);
  writeFileSync(join(settings.SPOT_DATA as string, "preferences.json"), '{"scheme":"dark"}');
  const server = await startServer(top, settings);
  const [ready] = await eventsOf(server, 1);
  await server.stop();
  expect(ready?.data).toEqual({
    threads: [{ id: "t1", path: "a.md", exchanges: [{ id: "t1", comment: "Why?" }] }],
    view: { seen: ["t1"], picked: "a.md" },
    preferences: { scheme: "dark" },
    session: { isBusy: false },
    version: VERSION,
  });
});

test("Given the page opened at its address, when it asks for / and for an address of the router, then each gets index.html with the page's headers", async () => {
  const server = await startServer(newRepository());
  const top = await fetch(`${server.page}/`);
  const routed = await fetch(`${server.page}/files?path=a.md`);
  const read = [
    { status: top.status, headers: Object.fromEntries(top.headers), text: await top.text() },
    { status: routed.status, text: await routed.text() },
  ];
  await server.stop();
  expect(read).toEqual([
    {
      status: 200,
      headers: {
        ...PAGE_HEADERS,
        "content-type": "text/html;charset=utf-8",
        "content-length": String(Buffer.byteLength(INDEX)),
        date: expect.any(String),
      },
      text: INDEX,
    },
    { status: 200, text: INDEX },
  ]);
});

test("Given the licenses that the build writes, when the page asks for LICENSES.md, then it gets them as plain text", async () => {
  const server = await startServer(newRepository());
  const response = await fetch(`${server.page}/LICENSES.md`);
  const read = [response.headers.get("content-type"), await response.text()];
  await server.stop();
  expect(read).toEqual([
    "text/plain; charset=utf-8",
    readFileSync(join(PLUGIN, "dist", "LICENSES.md"), "utf8"),
  ]);
});

test("Given a path that leads out of the built page, when the page asks for it, then it gets index.html", async () => {
  const server = await startServer(newRepository());
  const read = await answerOf(await fetch(`${server.page}/%2e%2e%2f.claude-plugin%2fplugin.json`));
  await server.stop();
  expect(read).toEqual({ status: 200, text: INDEX });
});

test("Given the mod's probe through the sandbox's proxy, when it asks /spot-probe with another Host, then it gets the token's digest", async () => {
  const server = await startServer(newRepository());
  const read = await answerOf(
    await fetch(`${server.page}/spot-probe`, { headers: { Host: "host.docker.internal:1" } }),
  );
  await server.stop();
  expect(read).toEqual({
    status: 200,
    text: new Bun.CryptoHasher("sha256").update(TOKEN).digest("hex"),
  });
});

test("Given a request of another Host, when it asks for the page, then it is refused with 403", async () => {
  const server = await startServer(newRepository());
  const read = await answerOf(await fetch(`${server.page}/`, { headers: { Host: "evil:1" } }));
  await server.stop();
  expect(read).toEqual({
    status: 403,
    text: `spot: refused the host evil:1; open ${server.page}/`,
  });
});

test("Given a comment from the page, when the server takes it and the mod pulls, then the page gets 202 with an id, the stream tells the thread, and the mod gets the comment under that id", async () => {
  const server = await startServer(newRepository());
  let id = "";
  const events = await eventsOf(server, 2, async () => {
    const response = await server.ask("/api/commands", {
      method: "POST",
      ...json({ command: "comment", params: { path: "a.md", start: 1, end: 1, comment: "Why?" } }),
    });
    id = ((await response.json()) as { id: string }).id;
  });
  const pulled = await (await server.tell("/commands")).json();
  const again = await (await server.tell("/commands")).json();
  await server.stop();
  expect([events[1], pulled, again]).toEqual([
    {
      event: "thread",
      data: {
        id,
        path: "a.md",
        lines: { start: 1, end: 1 },
        exchanges: [{ id, comment: "Why?", progress: "taken" }],
      },
    },
    [{ id, command: "comment", params: { path: "a.md", start: 1, end: 1, comment: "Why?" } }],
    [],
  ]);
});

test("Given a command that isn't JSON, when the page sends it, then it is refused with 400, naming JSON", async () => {
  const server = await startServer(newRepository());
  const read = await answerOf(await server.ask("/api/commands", { method: "POST", body: "{" }));
  await server.stop();
  expect(read).toEqual({ status: 400, text: "spot: a command must be JSON" });
});

test("Given where the user stands, when the page puts it, then the server answers 204 and keeps it in .spot/state.json", async () => {
  const top = newRepository();
  const server = await startServer(top);
  const response = await server.ask("/api/view", {
    method: "PUT",
    ...json({ seen: ["a"], picked: "a.md", rendered: false }),
  });
  await server.stop();
  expect([
    response.status,
    JSON.parse(readFileSync(join(top, ".spot", "state.json"), "utf8")),
  ]).toEqual([204, { threads: [], view: { seen: ["a"], picked: "a.md", rendered: false } }]);
});

test("Given a view with no seen, when the page puts it, then it is refused with 400, naming seen", async () => {
  const server = await startServer(newRepository());
  const read = await answerOf(await server.ask("/api/view", { method: "PUT", ...json({}) }));
  await server.stop();
  expect(read).toEqual({
    status: 400,
    text: 'spot: a view\'s "seen" must be a list of the ids of comments and replies',
  });
});

test("Given the user's preferences, when the page puts them, then the server answers 204 and keeps them in the data folder", async () => {
  const server = await startServer(newRepository());
  const response = await server.ask("/api/preferences", {
    method: "PUT",
    ...json({ language: "ja", lane: 300 }),
  });
  await server.stop();
  expect([
    response.status,
    JSON.parse(readFileSync(join(server.data, "preferences.json"), "utf8")),
  ]).toEqual([204, { language: "ja", lane: 300 }]);
});

test("Given a PUT to a path that keeps nothing, when the page sends it, then it is refused with 404 as no such API", async () => {
  const server = await startServer(newRepository());
  const read = await answerOf(await server.ask("/api/other", { method: "PUT", body: "{}" }));
  await server.stop();
  expect(read).toEqual({ status: 404, text: "spot: no such API" });
});

test("Given a thread on the page, when the page resolves it, then the server answers 204 and the stream tells it resolved", async () => {
  const top = newRepository();
  mkdirSync(join(top, ".spot"));
  writeFileSync(
    join(top, ".spot", "state.json"),
    JSON.stringify({ threads: [{ id: "t 1", path: "a.md", exchanges: [] }], view: { seen: [] } }),
  );
  const server = await startServer(top);
  let status = 0;
  const events = await eventsOf(server, 2, async () => {
    status = (await server.ask("/api/threads/t%201", { method: "DELETE" })).status;
  });
  await server.stop();
  expect([status, events[1]]).toEqual([204, { event: "resolved", data: { id: "t 1" } }]);
});

test("Given no thread of the id, when the page resolves it, then it is refused with 404", async () => {
  const server = await startServer(newRepository());
  const read = await answerOf(await server.ask("/api/threads/none", { method: "DELETE" }));
  await server.stop();
  expect(read).toEqual({ status: 404, text: "spot: no such thread on the page" });
});

test("Given an image of the repository, when the page asks for it, then it gets the image", async () => {
  const top = newRepository();
  writeFileSync(join(top, "a.svg"), "<svg/>");
  const server = await startServer(top);
  const response = await server.ask("/api/images/a.svg");
  const read = [response.headers.get("content-type"), await response.text()];
  await server.stop();
  expect(read).toEqual(["image/svg+xml", "<svg/>"]);
});

test("Given a POST to the images' path, when the page sends it, then it is refused with 404 as no such API", async () => {
  const server = await startServer(newRepository());
  const read = await answerOf(await server.ask("/api/images/a.svg", { method: "POST" }));
  await server.stop();
  expect(read).toEqual({ status: 404, text: "spot: no such API" });
});

test("Given an HTML file of the repository, when the page asks for its address, then it gets an address under /html/ for that file", async () => {
  const server = await startServer(newRepository());
  const response = await server.ask("/api/html?path=docs%2Fa%20b.html");
  const read = { status: response.status, body: await response.json() };
  await server.stop();
  expect(read).toEqual({
    status: 200,
    body: { address: expect.stringMatching(/^\/html\/[A-Za-z0-9_-]{22}\/docs\/a%20b\.html$/) },
  });
});

test("Given no path in the query, when the page asks for an HTML file's address, then it is refused with 400, naming path", async () => {
  const server = await startServer(newRepository());
  const read = await answerOf(await server.ask("/api/html"));
  await server.stop();
  expect(read).toEqual({ status: 400, text: "spot: name the HTML file as path in the query" });
});

test("Given an HTML file's address, when the HTML file's sandbox asks for a stylesheet beside it with no token and Origin null, then it gets the stylesheet", async () => {
  const top = newRepository();
  mkdirSync(join(top, "docs"));
  writeFileSync(join(top, "docs", "deck.css"), "h1 {}");
  const server = await startServer(top);
  const { address } = await (await server.ask("/api/html?path=docs%2Fdeck.html")).json();
  const response = await fetch(`${server.page}${address.replace(/deck\.html$/, "deck.css")}`, {
    headers: { Origin: "null" },
  });
  const read = [response.status, response.headers.get("content-type"), await response.text()];
  await server.stop();
  expect(read).toEqual([200, "text/css;charset=utf-8", "h1 {}"]);
});

test("Given an HTML file of the repository, when the page POSTs to its address, then it gets index.html, as for any address that names no file of the page", async () => {
  const top = newRepository();
  writeFileSync(join(top, "a.html"), "<p>a</p>");
  const server = await startServer(top);
  const { address } = await (await server.ask("/api/html?path=a.html")).json();
  const read = await answerOf(await server.ask(address, { method: "POST" }));
  await server.stop();
  expect(read).toEqual({ status: 200, text: INDEX });
});

test("Given a file of the repository, when it is written, then the stream tells the page it changed", async () => {
  const top = newRepository();
  const server = await startServer(top);
  const events = await eventsOf(server, 2, async () => writeFileSync(join(top, "a.md"), "x"));
  await server.stop();
  expect(events[1]).toEqual({ event: "changed", data: { path: "a.md" } });
});

async function withComment(): Promise<{ server: Server; id: string }> {
  const server = await startServer(newRepository());
  const response = await server.ask("/api/commands", {
    method: "POST",
    ...json({ command: "comment", params: { path: "a.md", comment: "Why?" } }),
  });
  return { server, id: ((await response.json()) as { id: string }).id };
}

test("Given a comment, when the mod tells its result, then the stream tells the result and the thread stays", async () => {
  const { server, id } = await withComment();
  const events = await eventsOf(server, 2, () =>
    server.tell("/results", { method: "POST", ...json({ id, result: { submitted: true } }) }),
  );
  await server.stop();
  expect([events[0]?.data.threads.length, events[1]]).toEqual([
    1,
    { event: "result", data: { id, result: { submitted: true } } },
  ]);
});

async function refusedOf(server: Server, id: string) {
  const events = await eventsOf(server, 3, () =>
    server.tell("/results", { method: "POST", ...json({ id, result: { error: "no" } }) }),
  );
  await server.stop();
  return events;
}

test("Given a comment, when the mod tells it was refused, then the stream tells it resolved, then the result", async () => {
  const { server, id } = await withComment();
  const events = await refusedOf(server, id);
  expect(events.slice(1)).toEqual([
    { event: "resolved", data: { id } },
    { event: "result", data: { id, result: { error: "no" } } },
  ]);
});

test("Given a result with no id, when the mod tells it, then it is refused with 400, naming the id", async () => {
  const server = await startServer(newRepository());
  const read = await answerOf(await server.tell("/results", { method: "POST", body: "{}" }));
  await server.stop();
  expect(read).toEqual({ status: 400, text: "spot: a result's \"id\" must be a command's id" });
});

test("Given a comment, when the mod tells its step, its quick word, its handoff and its answer, then the stream tells the thread after each", async () => {
  const { server, id } = await withComment();
  const events = await eventsOf(server, 5, async () => {
    await server.tell("/progress", { method: "POST", ...json({ id, progress: "waiting" }) });
    await server.tell("/interims", { method: "POST", ...json({ id, interim: "Busy." }) });
    await server.tell("/handoffs", { method: "POST", ...json({ id, handoff: "Handed on." }) });
    await server.tell("/answers", { method: "POST", ...json({ id, answer: "Because." }) });
  });
  await server.stop();
  const exchange = { id, comment: "Why?" };
  expect(events.slice(1).map((each) => each.data.exchanges)).toEqual([
    [{ ...exchange, progress: "waiting" }],
    [{ ...exchange, progress: "waiting", interim: "Busy." }],
    [{ ...exchange, progress: "waiting", interim: "Busy.", handoff: "Handed on." }],
    [{ ...exchange, interim: "Busy.", handoff: "Handed on.", answer: "Because." }],
  ]);
});

test("Given a comment whose work failed, when the page sends it again and the mod pulls, then the page gets 202 with the comment's id, the stream tells the thread failed and then taken, and the mod gets the comment again under its id", async () => {
  const { server, id } = await withComment();
  await server.tell("/commands");
  let sent: unknown;
  const events = await eventsOf(server, 3, async () => {
    await server.tell("/answers", { method: "POST", ...json({ id, failed: "spot: it failed." }) });
    const response = await server.ask("/api/commands", {
      method: "POST",
      ...json({ command: "again", params: { exchange: id } }),
    });
    sent = { status: response.status, body: await response.json() };
  });
  const pulled = await (await server.tell("/commands")).json();
  await server.stop();
  expect([sent, events.slice(1).map((each) => each.data.exchanges), pulled]).toEqual([
    { status: 202, body: { id } },
    [
      [{ id, comment: "Why?", failed: "spot: it failed." }],
      [{ id, comment: "Why?", progress: "taken" }],
    ],
    [{ id, command: "comment", params: { path: "a.md", comment: "Why?" } }],
  ]);
});

test("Given a comment sent again, when the mod tells the session refused it, then the stream tells the thread with the comment failed for why, then the result", async () => {
  const { server, id } = await withComment();
  await server.tell("/answers", { method: "POST", ...json({ id, interrupted: true }) });
  await server.ask("/api/commands", {
    method: "POST",
    ...json({ command: "again", params: { exchange: id } }),
  });
  const events = await refusedOf(server, id);
  expect(events.slice(1)).toEqual([
    {
      event: "thread",
      data: { id, path: "a.md", exchanges: [{ id, comment: "Why?", failed: "no" }] },
    },
    { event: "result", data: { id, result: { error: "no" } } },
  ]);
});

test("Given a comment still at work, when the page sends it again, then it is refused with 400, naming what it sends again", async () => {
  const { server, id } = await withComment();
  const read = await answerOf(
    await server.ask("/api/commands", {
      method: "POST",
      ...json({ command: "again", params: { exchange: id } }),
    }),
  );
  await server.stop();
  expect(read).toEqual({
    status: 400,
    text: 'spot: a command to send again must name by its "exchange" the id of a comment or reply on the page whose work was interrupted or failed',
  });
});

const COLOR = {
  question: "Which color do you prefer?",
  header: "Color",
  options: [
    { label: "Red (Recommended)", description: "A warm, bold color." },
    { label: "Blue", description: "A cool, calm color." },
  ],
  multiSelect: false,
};

test("Given a comment, when the mod tells a question of its turn and then the card's end, then the stream tells the thread with the open card, then with the card ended with its answers", async () => {
  const { server, id } = await withComment();
  const events = await eventsOf(server, 3, async () => {
    await server.tell("/questions", { method: "POST", ...json({ id, questions: [COLOR] }) });
    await server.tell("/choices", {
      method: "POST",
      ...json({ id, answers: { [COLOR.question]: "Blue" } }),
    });
  });
  await server.stop();
  expect(events.slice(1).map((each) => each.data.exchanges[0].choices)).toEqual([
    [{ questions: [COLOR] }],
    [{ questions: [COLOR], answers: { [COLOR.question]: "Blue" }, ended: true }],
  ]);
});

test("Given an open card, when the page answers it and the mod pulls, then the page gets 202, and the mod gets the answers under the comment's id", async () => {
  const { server, id } = await withComment();
  await server.tell("/commands");
  await server.tell("/questions", { method: "POST", ...json({ id, questions: [COLOR] }) });
  const answers = { [COLOR.question]: "Blue" };
  expect(
    await askedThenPulled(server, "/api/choices", { method: "POST", ...json({ id, answers }) }),
  ).toEqual([{ status: 202, text: "" }, [{ id, command: "choice", params: { answers } }]]);
});

test("Given a card that ended, when the page answers it, then it is refused with 409 and the mod gets nothing", async () => {
  const { server, id } = await withComment();
  await server.tell("/commands");
  await server.tell("/questions", { method: "POST", ...json({ id, questions: [COLOR] }) });
  await server.tell("/choices", { method: "POST", ...json({ id }) });
  const answered = await answerOf(
    await server.ask("/api/choices", {
      method: "POST",
      ...json({ id, answers: { [COLOR.question]: "Blue" } }),
    }),
  );
  const pulled = await (await server.tell("/commands")).json();
  await server.stop();
  expect([answered, pulled]).toEqual([
    { status: 409, text: "spot: the card has ended, or already took an answer" },
    [],
  ]);
});

test("Given an open card, when the page answers a question it doesn't hold, then it is refused with 400, naming the card's questions", async () => {
  const { server, id } = await withComment();
  await server.tell("/questions", { method: "POST", ...json({ id, questions: [COLOR] }) });
  const answered = await answerOf(
    await server.ask("/api/choices", {
      method: "POST",
      ...json({ id, answers: { "Which size?": "Large" } }),
    }),
  );
  await server.stop();
  expect(answered).toEqual({
    status: 400,
    text: 'spot: an answer to a card must answer each of its questions, and no other, with text: ["Which color do you prefer?"]',
  });
});

test("Given a question with no questions, when the mod tells it, then it is refused with 400, naming the questions' form", async () => {
  const server = await startServer(newRepository());
  const read = await answerOf(
    await server.tell("/questions", { method: "POST", ...json({ id: "a", questions: [] }) }),
  );
  await server.stop();
  expect(read).toEqual({
    status: 400,
    text: 'spot: a question\'s "questions" must be a list of { "question": <text>, "header": <text>, "options": [{ "label": <text>, "description": <text> }, ...], "multiSelect": <true or false> }, each with one option or more',
  });
});

test("Given a card's end with no id, when the mod tells it, then it is refused with 400, naming the id", async () => {
  const server = await startServer(newRepository());
  const read = await answerOf(await server.tell("/choices", { method: "POST", body: "{}" }));
  await server.stop();
  expect(read).toEqual({
    status: 400,
    text: "spot: an ended card's \"id\" must be a command's id",
  });
});

test("Given a card that the last run left open, when the server starts again, then the stream starts with the card ended with no answers", async () => {
  const top = newRepository();
  const first = await startServer(top);
  const response = await first.ask("/api/commands", {
    method: "POST",
    ...json({ command: "comment", params: { comment: "Pick one." } }),
  });
  const { id } = (await response.json()) as { id: string };
  await first.tell("/questions", { method: "POST", ...json({ id, questions: [COLOR] }) });
  await first.stop();
  const again = await startServer(top);
  const events = await eventsOf(again, 1);
  await again.stop();
  expect(events[0]?.data.threads).toEqual([
    {
      id,
      exchanges: [{ id, comment: "Pick one.", choices: [{ questions: [COLOR], ended: true }] }],
    },
  ]);
});

const BASH = { request: "p1", tool: "Bash", input: { command: "touch made.txt" } };

// It waits until the stream shows the card, as the page then finds it there.
async function asked(server: Server, id: string): Promise<{ waited: Promise<Response> }> {
  const waited = server.tell("/permissions", { method: "POST", ...json({ id, ...BASH }) });
  let threads: Array<{ exchanges: Array<{ permissions?: unknown }> }> = [];
  while (threads[0]?.exchanges[0]?.permissions === undefined) {
    threads = (await eventsOf(server, 1))[0]?.data.threads;
  }
  return { waited };
}

test("Given a comment whose work asks a permission, when the page allows it, then the page gets 202, the mod's wait answers with allow, and the stream that showed the open card tells the thread with the card allowed", async () => {
  const { server, id } = await withComment();
  const { waited } = await asked(server, id);
  let answered = { status: 0, text: "" };
  const events = await eventsOf(server, 2, async () => {
    answered = await answerOf(
      await server.ask("/api/permissions", {
        method: "POST",
        ...json({ id, request: "p1", decision: "allow" }),
      }),
    );
  });
  const wait = await answerOf(await waited);
  await server.stop();
  expect([answered, wait, events.map((each) => each.data)]).toEqual([
    { status: 202, text: "" },
    { status: 200, text: '{"decision":"allow"}' },
    [
      expect.objectContaining({
        threads: [
          expect.objectContaining({
            exchanges: [expect.objectContaining({ permissions: [BASH] })],
          }),
        ],
      }),
      expect.objectContaining({
        exchanges: [
          expect.objectContaining({ permissions: [{ ...BASH, decision: "allow", ended: true }] }),
        ],
      }),
    ],
  ]);
});

test("Given an open permission request, when the mod tells that it was settled elsewhere, then the mod's wait answers with no decision and the card ends with none", async () => {
  const { server, id } = await withComment();
  const { waited } = await asked(server, id);
  const told = await answerOf(
    await server.tell("/permission-ends", { method: "POST", ...json({ id, request: "p1" }) }),
  );
  const wait = await answerOf(await waited);
  const events = await eventsOf(server, 1);
  await server.stop();
  expect([told, wait, events[0]?.data.threads[0].exchanges[0].permissions]).toEqual([
    { status: 204, text: "" },
    { status: 200, text: "{}" },
    [{ ...BASH, ended: true }],
  ]);
});

test("Given a permission request settled elsewhere, when the page denies it, then it is refused with 409", async () => {
  const { server, id } = await withComment();
  const { waited } = await asked(server, id);
  await server.tell("/permission-ends", { method: "POST", ...json({ id, request: "p1" }) });
  await waited;
  const answered = await answerOf(
    await server.ask("/api/permissions", {
      method: "POST",
      ...json({ id, request: "p1", decision: "deny" }),
    }),
  );
  await server.stop();
  expect(answered).toEqual({ status: 409, text: "spot: the permission request has ended" });
});

test("Given no thread holds the id, when the mod asks a permission, then its wait answers at once with no decision", async () => {
  const server = await startServer(newRepository());
  const wait = await answerOf(
    await server.tell("/permissions", { method: "POST", ...json({ id: "a", ...BASH }) }),
  );
  await server.stop();
  expect(wait).toEqual({ status: 200, text: "{}" });
});

test("Given a permission request of no tool, when the mod asks it, then it is refused with 400, naming the request's form", async () => {
  const server = await startServer(newRepository());
  const read = await answerOf(
    await server.tell("/permissions", { method: "POST", ...json({ id: "a", ...BASH, tool: "" }) }),
  );
  await server.stop();
  expect(read).toEqual({
    status: 400,
    text: 'spot: a permission request must be { "id": <a command\'s id>, "request": <its id>, "tool": <the tool\'s name>, "input": <the tool\'s arguments, a JSON object> }',
  });
});

test("Given a step that the mod doesn't take, when the mod tells it, then it is refused with 400, naming the steps", async () => {
  const server = await startServer(newRepository());
  const read = await answerOf(
    await server.tell("/progress", { method: "POST", ...json({ id: "a", progress: "x" }) }),
  );
  await server.stop();
  expect(read).toEqual({
    status: 400,
    text: 'spot: a step\'s "progress" must be "waiting" or "running"',
  });
});

test("Given the session, when the mod tells it, then the stream tells it and a page that opens later starts with it", async () => {
  const server = await startServer(newRepository());
  const session = { isBusy: true, branch: "main" };
  const events = await eventsOf(server, 2, () =>
    server.tell("/session", { method: "POST", ...json(session) }),
  );
  const [later] = await eventsOf(server, 1);
  await server.stop();
  expect([events[1], later?.data.session]).toEqual([{ event: "session", data: session }, session]);
});

test("Given a session with no isBusy, when the mod tells it, then it is refused with 400", async () => {
  const server = await startServer(newRepository());
  const read = await answerOf(await server.tell("/session", { method: "POST", body: "{}" }));
  await server.stop();
  expect(read).toEqual({
    status: 400,
    text: 'spot: a session must be a JSON object whose "isBusy" is true or false',
  });
});

test("Given requests that the mod's side doesn't take, when the mod sends them, then each is refused with 404", async () => {
  const server = await startServer(newRepository());
  const posted = await answerOf(await server.tell("/other", { method: "POST" }));
  const got = await answerOf(await server.tell("/session"));
  await server.stop();
  expect([posted, got]).toEqual([
    { status: 404, text: "spot: no such request" },
    { status: 404, text: "spot: no such request" },
  ]);
});

test("Given the server running, when its socket is looked at and the mod stops it, then the socket is the user's alone while it runs, and gone once it ends with 0", async () => {
  const server = await startServer(newRepository());
  const mode = statSync(server.socket).mode & 0o777;
  const ended = await server.stop();
  expect([mode, ended.exitCode, existsSync(server.socket)]).toEqual([0o600, 0, false]);
});

test("Given a token of the wrong form, when the server starts, then it exits with 2, naming SPOT_TOKEN", async () => {
  const ended = await runServer(newRepository(), { ...settingsFor(freePort()), SPOT_TOKEN: "x" });
  expect(ended).toEqual({
    exitCode: 2,
    stdout: "",
    stderr: "spot: SPOT_TOKEN must be 22 characters of URL-safe Base64 without padding\n",
  });
});

test("Given a state.json that isn't JSON, when the server starts, then it exits with 2, naming the file and the fix", async () => {
  const top = newRepository();
  mkdirSync(join(top, ".spot"));
  writeFileSync(join(top, ".spot", "state.json"), "{");
  const ended = await runServer(top, settingsFor(freePort()));
  expect(ended).toEqual({
    exitCode: 2,
    stdout: "",
    stderr: `spot: ${join(top, ".spot", "state.json")} can't be read: it must be JSON. Fix the file or remove it, then run /spot:up again\n`,
  });
});

test("Given a state.json that is a folder, when the server starts, then it stops with the read's error", async () => {
  const top = newRepository();
  mkdirSync(join(top, ".spot", "state.json"), { recursive: true });
  const ended = await runServer(top, settingsFor(freePort()));
  expect([ended.exitCode, ended.stderr.includes("EISDIR")]).toEqual([1, true]);
});

test("Given the port of a server kept in use, when the server starts again on it, then it exits with 2, naming the port", async () => {
  const taken = createServer().listen(0, "127.0.0.1");
  await new Promise((resolve) => taken.once("listening", resolve));
  const port = (taken.address() as { port: number }).port;
  const ended = await runServer(newRepository(), settingsFor(port));
  taken.close();
  expect(ended).toEqual({
    exitCode: 2,
    stdout: "",
    stderr: `spot: port ${port} of 127.0.0.1 is in use\n`,
  });
});

async function hold(port: number, address: string) {
  for (;;) {
    const taken = createServer().listen(port, address);
    const failed = await new Promise((resolve) => {
      taken.once("listening", () => resolve(false));
      taken.once("error", () => resolve(true));
    });
    if (!failed) return taken;
    await Bun.sleep(50);
  }
}

test("Given no port and port 7531 in use, when the server starts, then it listens on a free port, which it prints and answers the page on", async () => {
  // The test holds 7531 itself, as another program that holds it, such as spot's server of another
  // session or of another run of the tests, may let it go before the server starts, which would
  // then take it. It holds the port on ::1, where a session's server, on 127.0.0.1 or 0.0.0.0,
  // doesn't hold it, so that the test doesn't wait for a session that runs on.
  const taken = await hold(7531, "::1");
  const server = await startServer(newRepository(), {
    ...settingsFor(freePort()),
    SPOT_ADDRESS: "::1",
    SPOT_PORT: "",
  });
  const response = await server.ask("/");
  const ended = await server.stop();
  taken.close();
  expect([new URL(server.page).port === "7531", response.status, ended.exitCode]).toEqual([
    false,
    200,
    0,
  ]);
});

test("Given an address that no interface of the machine holds, when the server starts on it, then it stops with the listen's error", async () => {
  const ended = await runServer(newRepository(), {
    ...settingsFor(freePort()),
    SPOT_ADDRESS: "192.0.2.1",
  });
  expect([ended.exitCode, ended.stdout]).toEqual([1, ""]);
});

test("Given a .spot/ where state.json can't be written, when the page puts where the user stands, then the server answers 500", async () => {
  const top = newRepository();
  mkdirSync(join(top, ".spot", "state.json.new"), { recursive: true });
  const server = await startServer(top);
  const response = await server.ask("/api/view", { method: "PUT", ...json({ seen: [] }) });
  await server.stop();
  expect(response.status).toBe(500);
});

async function running(server: Server, id: string): Promise<void> {
  await server.tell("/commands");
  await server.tell("/progress", { method: "POST", ...json({ id, progress: "running" }) });
}

test("Given a comment whose work runs, when the page stops it and the mod pulls, then the page gets 202, the mod gets the stop of the comment's work, and the thread stays as it stood", async () => {
  const { server, id } = await withComment();
  await running(server, id);
  const answered = await answerOf(await server.ask(`/api/threads/${id}/stop`, { method: "POST" }));
  const pulled = await (await server.tell("/commands")).json();
  const events = await eventsOf(server, 1);
  await server.stop();
  expect([answered, pulled, events[0]?.data.threads]).toEqual([
    { status: 202, text: "" },
    [{ id, command: "stop", params: { exchanges: [id] } }],
    [{ id, path: "a.md", exchanges: [{ id, comment: "Why?", progress: "running" }] }],
  ]);
});

async function answeredThenResumed(server: Server, id: string): Promise<void> {
  await running(server, id);
  await server.tell("/answers", { method: "POST", ...json({ id, answer: "That waits." }) });
  await server.tell("/resumes", { method: "POST", ...json({ id }) });
}

// What the stream tells of the thread once the mod tells `path` of the comment `id`, the server
// stopped after.
async function threadToldAfter(server: Server, path: string, id: string): Promise<unknown> {
  const events = await eventsOf(server, 2, () =>
    server.tell(path, { method: "POST", ...json({ id }) }),
  );
  await server.stop();
  return events[1];
}

test("Given a comment whose turn ended with an answer, when the mod tells that a subagent took up its work, then the stream tells it running, its answer as its handoff", async () => {
  const { server, id } = await withComment();
  await running(server, id);
  await server.tell("/answers", { method: "POST", ...json({ id, answer: "That waits." }) });
  expect(await threadToldAfter(server, "/resumes", id)).toEqual({
    event: "thread",
    data: {
      id,
      path: "a.md",
      exchanges: [{ id, comment: "Why?", progress: "running", handoff: "That waits." }],
    },
  });
});

test("Given a comment whose turn ended with an answer, when the mod tells that its work waits its turn, then the stream tells it waiting its turn, its answer as its handoff", async () => {
  const { server, id } = await withComment();
  await running(server, id);
  await server.tell("/answers", { method: "POST", ...json({ id, answer: "That waits." }) });
  expect(await threadToldAfter(server, "/defers", id)).toEqual({
    event: "thread",
    data: {
      id,
      path: "a.md",
      exchanges: [{ id, comment: "Why?", progress: "deferred", handoff: "That waits." }],
    },
  });
});

test("Given a deferral with no id, when the mod tells it, then it is refused with 400, naming the id", async () => {
  const server = await startServer(newRepository());
  const read = await answerOf(await server.tell("/defers", { method: "POST", body: "{}" }));
  await server.stop();
  expect(read).toEqual({ status: 400, text: "spot: a deferral's \"id\" must be a command's id" });
});

test("Given a resumption with no id, when the mod tells it, then it is refused with 400, naming the id", async () => {
  const server = await startServer(newRepository());
  const read = await answerOf(await server.tell("/resumes", { method: "POST", body: "{}" }));
  await server.stop();
  expect(read).toEqual({ status: 400, text: "spot: a resumption's \"id\" must be a command's id" });
});

test("Given a comment whose work a subagent took up after its turn ended, when the page stops it and the mod pulls, then the page gets 202 and the mod gets the stop of the comment's work", async () => {
  const { server, id } = await withComment();
  await answeredThenResumed(server, id);
  expect(await askedThenPulled(server, `/api/threads/${id}/stop`, { method: "POST" })).toEqual([
    { status: 202, text: "" },
    [{ id, command: "stop", params: { exchanges: [id] } }],
  ]);
});

test("Given a comment whose work a subagent took up after its turn ended, when the page resolves its thread and the mod pulls, then the page gets 204 and the mod gets the stop of the comment's work", async () => {
  const { server, id } = await withComment();
  await answeredThenResumed(server, id);
  expect(await askedThenPulled(server, `/api/threads/${id}`, { method: "DELETE" })).toEqual([
    { status: 204, text: "" },
    [{ id, command: "stop", params: { exchanges: [id] } }],
  ]);
});

test("Given a comment handed on whose work runs, when the mod tells that a later reply took its subagent on, then the stream tells its handoff as its answer, no longer running", async () => {
  const { server, id } = await withComment();
  await running(server, id);
  await server.tell("/handoffs", { method: "POST", ...json({ id, handoff: "Handed on." }) });
  expect(await threadToldAfter(server, "/passes", id)).toEqual({
    event: "thread",
    data: { id, path: "a.md", exchanges: [{ id, comment: "Why?", answer: "Handed on." }] },
  });
});

test("Given a passing on with no id, when the mod tells it, then it is refused with 400, naming the id", async () => {
  const server = await startServer(newRepository());
  const read = await answerOf(await server.tell("/passes", { method: "POST", body: "{}" }));
  await server.stop();
  expect(read).toEqual({ status: 400, text: "spot: a passing on's \"id\" must be a command's id" });
});

test("Given a comment that waits for Claude Code, when the page stops its thread, then it is refused with 409 and the mod gets nothing", async () => {
  const { server, id } = await withComment();
  await server.tell("/commands");
  expect(await askedThenPulled(server, `/api/threads/${id}/stop`, { method: "POST" })).toEqual([
    { status: 409, text: "spot: no work of Claude Code's runs in the thread" },
    [],
  ]);
});

test("Given no thread of the id, when the page stops it, then it is refused with 404", async () => {
  const server = await startServer(newRepository());
  const read = await answerOf(await server.ask("/api/threads/none/stop", { method: "POST" }));
  await server.stop();
  expect(read).toEqual({ status: 404, text: "spot: no such thread on the page" });
});

test("Given a comment whose work runs and asks a permission, when the page resolves its thread, then the page gets 204, the mod's wait answers with no decision, the mod gets the stop of the comment's work, and the stream tells it resolved", async () => {
  const { server, id } = await withComment();
  await running(server, id);
  const { waited } = await asked(server, id);
  let status = 0;
  const events = await eventsOf(server, 3, async () => {
    status = (await server.ask(`/api/threads/${id}`, { method: "DELETE" })).status;
  });
  const wait = await answerOf(await waited);
  const pulled = await (await server.tell("/commands")).json();
  await server.stop();
  expect([status, wait, pulled, events.slice(1)]).toEqual([
    204,
    { status: 200, text: "{}" },
    [{ id, command: "stop", params: { exchanges: [id] } }],
    [
      {
        event: "thread",
        data: {
          id,
          path: "a.md",
          exchanges: [
            { id, comment: "Why?", progress: "running", permissions: [{ ...BASH, ended: true }] },
          ],
        },
      },
      { event: "resolved", data: { id } },
    ],
  ]);
});

test("Given a comment whose work has ended, when the page resolves its thread, then the mod gets nothing", async () => {
  const { server, id } = await withComment();
  await running(server, id);
  await server.tell("/answers", { method: "POST", ...json({ id, answer: "As it counts." }) });
  await server.ask(`/api/threads/${id}`, { method: "DELETE" });
  const pulled = await (await server.tell("/commands")).json();
  await server.stop();
  expect(pulled).toEqual([]);
});
