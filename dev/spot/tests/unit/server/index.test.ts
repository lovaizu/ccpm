import { expect, test } from "bun:test";
import { mkdirSync, readFileSync, statSync, writeFileSync, existsSync } from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";
import * as v from "valibot";
import { newRepository } from "../folders";
import { aString, aStringMatching } from "../matchers";
import { PLUGIN } from "../processes";
import { freePort, runServer, settingsFor, startServer, TOKEN, type Server } from "./server";

const VERSION = v.parse(
  v.object({ version: v.string() }),
  JSON.parse(readFileSync(join(PLUGIN, ".claude-plugin", "plugin.json"), "utf8")),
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

async function eventsOf(
  server: Server,
  count: number,
  act: () => Promise<unknown> = async () => {},
) {
  const leave = new AbortController();
  const response = await server.ask("/api/events", { signal: leave.signal });
  if (response.body === null) throw new Error("the events came with no body");
  const reader = response.body.getReader();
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
    .map((block): { event: string | undefined; data: unknown } => {
      const [event, data] = block.split("\n");
      return { event: event?.slice("event: ".length), data: JSON.parse(data?.slice(6) ?? "") };
    });
}

const json = (value: unknown) => ({ body: JSON.stringify(value) });
const bodyOf = (response: Response): Promise<unknown> => response.json();

const HasAddress = v.object({ address: v.string() });
const HasThreads = v.object({ threads: v.array(v.unknown()) });
const HasExchanges = v.object({ exchanges: v.unknown() });
const HasPermissions = v.object({
  threads: v.array(
    v.object({ exchanges: v.array(v.object({ permissions: v.optional(v.unknown()) })) }),
  ),
});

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

test("Given the work and the preferences that the last run kept, when the server starts, then the stream starts with them, each comment whose work hadn't ended done and failed", async () => {
  const top = newRepository();
  const settings = settingsFor(freePort());
  const thread = {
    id: "t1",
    path: "a.md",
    exchanges: [{ id: "t1", comment: "Why?", state: "doing" }],
  };
  mkdirSync(join(top, ".spot"));
  writeFileSync(
    join(top, ".spot", "state.json"),
    JSON.stringify({ threads: [thread], view: { seen: ["m1"], picked: "a.md" } }),
  );
  mkdirSync(settings.SPOT_DATA);
  writeFileSync(join(settings.SPOT_DATA, "preferences.json"), '{"scheme":"dark"}');
  const server = await startServer(top, settings);
  const [ready] = await eventsOf(server, 1);
  await server.stop();
  expect(ready?.data).toEqual({
    threads: [
      {
        id: "t1",
        path: "a.md",
        exchanges: [
          {
            id: "t1",
            comment: "Why?",
            state: "done",
            failed: "spot's server stopped before the work ended.",
          },
        ],
      },
    ],
    view: { seen: ["m1"], picked: "a.md" },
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
  expect<unknown>(read).toEqual([
    {
      status: 200,
      headers: {
        ...PAGE_HEADERS,
        "content-type": "text/html;charset=utf-8",
        "content-length": String(Buffer.byteLength(INDEX)),
        date: aString,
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

const ID = "2a3a4134-3756-4e58-affd-083f7b3fa585";

test("Given a comment from the page under its id, when the server takes it and the mod pulls, then the page gets 202 with the id, the stream tells the thread, and the mod gets the comment under that id", async () => {
  const server = await startServer(newRepository());
  const id = ID;
  let sent: unknown;
  const events = await eventsOf(server, 2, async () => {
    const response = await server.ask("/api/commands", {
      method: "POST",
      ...json({
        id,
        command: "comment",
        params: { path: "a.md", start: 1, end: 1, comment: "Why?" },
      }),
    });
    sent = { status: response.status, body: await bodyOf(response) };
  });
  const pulled = await bodyOf(await server.tell("/commands"));
  const again = await bodyOf(await server.tell("/commands"));
  await server.stop();
  expect([sent, events[1], pulled, again]).toEqual([
    { status: 202, body: { id } },
    {
      event: "thread",
      data: {
        id,
        path: "a.md",
        lines: { start: 1, end: 1 },
        exchanges: [{ id, comment: "Why?", state: "waiting" }],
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
    text: 'spot: a view\'s "seen" must be a list of the ids of messages, not left out',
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

test("Given a thread on the page, when the page resolves it and the mod asks for the review, then the mod gets the thread marked resolved, and .spot/state.json keeps it so", async () => {
  const top = newRepository();
  const thread = {
    id: "t1",
    path: "a.md",
    exchanges: [{ id: "t1", comment: "Why?", state: "done" }],
  };
  mkdirSync(join(top, ".spot"));
  writeFileSync(
    join(top, ".spot", "state.json"),
    JSON.stringify({ threads: [thread], view: { seen: [] } }),
  );
  const server = await startServer(top);
  await server.ask("/api/threads/t1", { method: "DELETE" });
  const review = await bodyOf(await server.tell("/review"));
  await server.stop();
  const kept = v.parse(
    HasThreads,
    JSON.parse(readFileSync(join(top, ".spot", "state.json"), "utf8")),
  );
  expect([review, kept.threads]).toEqual([
    [{ ...thread, resolved: true }],
    [{ ...thread, resolved: true }],
  ]);
});

test("Given a resolved thread and an open one that the last run kept, when the server starts and the mod asks for the review, then the page starts with the open one and the review holds both in the order they opened", async () => {
  const top = newRepository();
  const resolved = {
    id: "t1",
    path: "a.md",
    exchanges: [{ id: "t1", comment: "No commas here.", state: "done" }],
    resolved: true,
  };
  const open = { id: "t2", exchanges: [{ id: "t2", comment: "How?", state: "done" }] };
  mkdirSync(join(top, ".spot"));
  writeFileSync(
    join(top, ".spot", "state.json"),
    JSON.stringify({ threads: [resolved, open], view: { seen: [] } }),
  );
  const server = await startServer(top);
  const [ready] = await eventsOf(server, 1);
  const review = await bodyOf(await server.tell("/review"));
  await server.stop();
  expect([v.parse(HasThreads, ready?.data).threads, review]).toEqual([[open], [resolved, open]]);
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
  const read = { status: response.status, body: await bodyOf(response) };
  await server.stop();
  expect(read).toEqual({
    status: 200,
    body: { address: aStringMatching(/^\/html\/[A-Za-z0-9_-]{22}\/docs\/a%20b\.html$/) },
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
  const { address } = v.parse(
    HasAddress,
    await bodyOf(await server.ask("/api/html?path=docs%2Fdeck.html")),
  );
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
  const { address } = v.parse(HasAddress, await bodyOf(await server.ask("/api/html?path=a.html")));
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
  await server.ask("/api/commands", {
    method: "POST",
    ...json({ id: ID, command: "comment", params: { path: "a.md", comment: "Why?" } }),
  });
  return { server, id: ID };
}

test("Given a comment, when the mod tells its result, then the stream tells the result and the thread stays", async () => {
  const { server, id } = await withComment();
  const events = await eventsOf(server, 2, () =>
    server.tell("/results", { method: "POST", ...json({ id, result: { submitted: true } }) }),
  );
  await server.stop();
  expect([v.parse(HasThreads, events[0]?.data).threads.length, events[1]]).toEqual([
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

test("Given a passage, when the mod tells a part of its result and then the result, then the stream tells the part, then the result", async () => {
  const server = await startServer(newRepository());
  const part = { id: ID, part: [{ id: 0, text: "メモ" }] };
  const events = await eventsOf(server, 3, async () => {
    await server.tell("/parts", { method: "POST", ...json(part) });
    await server.tell("/results", { method: "POST", ...json({ id: ID, result: {} }) });
  });
  await server.stop();
  expect(events.slice(1)).toEqual([
    { event: "part", data: part },
    { event: "result", data: { id: ID, result: {} } },
  ]);
});

test("Given a part with no id, when the mod tells it, then it is refused with 400, naming the id", async () => {
  const server = await startServer(newRepository());
  const read = await answerOf(await server.tell("/parts", { method: "POST", body: "{}" }));
  await server.stop();
  expect(read).toEqual({
    status: 400,
    text: "spot: a part's \"id\" must be a command's id, not left out",
  });
});

test("Given a result with no id, when the mod tells it, then it is refused with 400, naming the id", async () => {
  const server = await startServer(newRepository());
  const read = await answerOf(await server.tell("/results", { method: "POST", body: "{}" }));
  await server.stop();
  expect(read).toEqual({
    status: 400,
    text: "spot: a result's \"id\" must be a command's id, not left out",
  });
});

const COLOR = {
  question: "Which color do you prefer?",
  header: "Color",
  options: [
    { label: "Red", description: "A warm, bold color." },
    { label: "Blue", description: "A cool, calm color." },
  ],
  multiSelect: false,
  recommended: "Red",
};

test("Given a comment, when the mod tells it doing, its worker's first word, a card, and done, then the stream tells the thread after each, the messages in the order they came", async () => {
  const { server, id } = await withComment();
  const events = await eventsOf(server, 5, async () => {
    await server.tell("/states", { method: "POST", ...json({ id, state: "doing" }) });
    await server.tell("/messages", { method: "POST", ...json({ id, text: "Looking." }) });
    await server.tell("/messages", { method: "POST", ...json({ id, questions: [COLOR] }) });
    await server.tell("/states", { method: "POST", ...json({ id, state: "done" }) });
  });
  await server.stop();
  const exchange = { id, comment: "Why?" };
  const said = { id: aString, text: "Looking." };
  const card = { id: aString, questions: [COLOR] };
  expect(events.slice(1).map((each) => v.parse(HasExchanges, each.data).exchanges)).toEqual([
    [{ ...exchange, state: "doing" }],
    [{ ...exchange, state: "doing", messages: [said] }],
    [{ ...exchange, state: "doing", messages: [said, card] }],
    [{ ...exchange, state: "done", messages: [said, card] }],
  ]);
});

test("Given a comment, when the mod tells that its work stopped, then the stream tells the thread with the comment done and stopped", async () => {
  const { server, id } = await withComment();
  const events = await eventsOf(server, 2, () =>
    server.tell("/endings", { method: "POST", ...json({ id, stopped: true }) }),
  );
  await server.stop();
  expect(v.parse(HasExchanges, events[1]?.data).exchanges).toEqual([
    { id, comment: "Why?", state: "done", stopped: true },
  ]);
});

test("Given a state that the mod doesn't take, when the mod tells it, then it is refused with 400, naming the states", async () => {
  const server = await startServer(newRepository());
  const read = await answerOf(
    await server.tell("/states", { method: "POST", ...json({ id: "a", state: "running" }) }),
  );
  await server.stop();
  expect(read).toEqual({
    status: 400,
    text: 'spot: a state\'s "state" must be "waiting", "doing", or "done", not "running"',
  });
});

test("Given a card with no questions, when the mod tells it, then it is refused with 400, naming the card's form", async () => {
  const server = await startServer(newRepository());
  const read = await answerOf(
    await server.tell("/messages", { method: "POST", ...json({ id: "a", questions: [] }) }),
  );
  await server.stop();
  expect(read).toEqual({
    status: 400,
    text: 'spot: a card\'s "questions" must be a list of { "question": <text>, "header": <text>, "options": [{ "label": <text>, "description": <text> }, ...], "multiSelect": <true or false>, "recommended": <the label of one of its options> }, each with one option or more, not []',
  });
});

test("Given an ending of neither form, when the mod tells it, then it is refused with 400, naming the two forms", async () => {
  const server = await startServer(newRepository());
  const read = await answerOf(
    await server.tell("/endings", { method: "POST", ...json({ id: "a", answer: "Done." }) }),
  );
  await server.stop();
  expect(read).toEqual({
    status: 400,
    text: 'spot: an ending must hold one of "failed", the text of why the work failed, or "stopped": true, not {"id":"a","answer":"Done."}',
  });
});

test("Given a comment whose work failed, when the page sends it again and the mod pulls, then the page gets 202 with the comment's id, the stream tells the thread failed and then waiting, and the mod gets the comment again under its id", async () => {
  const { server, id } = await withComment();
  await server.tell("/commands");
  let sent: unknown;
  const events = await eventsOf(server, 3, async () => {
    await server.tell("/endings", { method: "POST", ...json({ id, failed: "spot: it failed." }) });
    const response = await server.ask("/api/commands", {
      method: "POST",
      ...json({ id, command: "again", params: { exchange: id } }),
    });
    sent = { status: response.status, body: await bodyOf(response) };
  });
  const pulled = await bodyOf(await server.tell("/commands"));
  await server.stop();
  expect([
    sent,
    events.slice(1).map((each) => v.parse(HasExchanges, each.data).exchanges),
    pulled,
  ]).toEqual([
    { status: 202, body: { id } },
    [
      [{ id, comment: "Why?", state: "done", failed: "spot: it failed." }],
      [{ id, comment: "Why?", state: "waiting" }],
    ],
    [{ id, command: "comment", params: { path: "a.md", comment: "Why?" } }],
  ]);
});

test("Given a comment sent again, when the mod tells the session refused it, then the stream tells the thread with the comment failed for why, then the result", async () => {
  const { server, id } = await withComment();
  await server.tell("/endings", { method: "POST", ...json({ id, stopped: true }) });
  await server.ask("/api/commands", {
    method: "POST",
    ...json({ id, command: "again", params: { exchange: id } }),
  });
  const events = await refusedOf(server, id);
  expect(events.slice(1)).toEqual([
    {
      event: "thread",
      data: {
        id,
        path: "a.md",
        exchanges: [{ id, comment: "Why?", state: "done", failed: "no" }],
      },
    },
    { event: "result", data: { id, result: { error: "no" } } },
  ]);
});

test("Given a comment still at work, when the page sends it again, then it is refused with 400, naming what it sends again", async () => {
  const { server, id } = await withComment();
  const read = await answerOf(
    await server.ask("/api/commands", {
      method: "POST",
      ...json({ id, command: "again", params: { exchange: id } }),
    }),
  );
  await server.stop();
  expect(read).toEqual({
    status: 400,
    text: 'spot: a command to send again must name by its "exchange" the id of a comment or reply on the page whose work failed or was stopped',
  });
});

const BASH = { request: "p1", tool: "Bash", input: { command: "touch made.txt" } };

// The page finds a card only in the stream, so a case acts on it once the stream shows it.
async function asked(server: Server, id: string): Promise<{ waited: Promise<Response> }> {
  const waited = server.tell("/permissions", { method: "POST", ...json({ id, ...BASH }) });
  let threads: v.InferOutput<typeof HasPermissions>["threads"] = [];
  while (threads[0]?.exchanges[0]?.permissions === undefined) {
    threads = v.parse(HasPermissions, (await eventsOf(server, 1))[0]?.data).threads;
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
            exchanges: [expect.objectContaining({ permissions: [{ ...BASH, after: 0 }] })],
          }),
        ],
      }),
      expect.objectContaining({
        exchanges: [
          expect.objectContaining({
            permissions: [{ ...BASH, after: 0, decision: "allow", ended: true }],
          }),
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
  expect([
    told,
    wait,
    v.parse(HasPermissions, events[0]?.data).threads[0]?.exchanges[0]?.permissions,
  ]).toEqual([
    { status: 204, text: "" },
    { status: 200, text: "{}" },
    [{ ...BASH, after: 0, ended: true }],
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
    text: 'spot: a permission request must be { "id": <a command\'s id>, "request": <its id>, "tool": <the tool\'s name>, "input": <the tool\'s arguments, a JSON object> }, not "" at tool',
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
  expect([events[1], v.parse(v.object({ session: v.unknown() }), later?.data).session]).toEqual([
    { event: "session", data: session },
    session,
  ]);
});

test("Given the workers' model chosen on the page, when the mod asks for it, then it gets the model by its alias", async () => {
  const server = await startServer(newRepository());
  await server.ask("/api/preferences", { method: "PUT", ...json({ model: "opus" }) });
  const read = await answerOf(await server.tell("/model"));
  await server.stop();
  expect(read).toEqual({ status: 200, text: '{"model":"opus"}' });
});

test("Given no model chosen on the page, when the mod asks for the workers' model, then it gets none, as the workers take the session's", async () => {
  const server = await startServer(newRepository());
  const read = await answerOf(await server.tell("/model"));
  await server.stop();
  expect(read).toEqual({ status: 200, text: "{}" });
});

test("Given a session with no isBusy, when the mod tells it, then it is refused with 400", async () => {
  const server = await startServer(newRepository());
  const read = await answerOf(await server.tell("/session", { method: "POST", body: "{}" }));
  await server.stop();
  expect(read).toEqual({
    status: 400,
    text: 'spot: a session must be a JSON object whose "isBusy" is true or false, not left out',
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
  const { port } = v.parse(v.object({ port: v.number() }), taken.address());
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

async function doing(server: Server, id: string): Promise<void> {
  await server.tell("/commands");
  await server.tell("/states", { method: "POST", ...json({ id, state: "doing" }) });
}

test("Given a comment being done, when the page stops it and the mod pulls, then the page gets 202, the mod gets the stop of the comment's work, and the thread stays as it stood", async () => {
  const { server, id } = await withComment();
  await doing(server, id);
  const answered = await answerOf(await server.ask(`/api/threads/${id}/stop`, { method: "POST" }));
  const pulled = await bodyOf(await server.tell("/commands"));
  const events = await eventsOf(server, 1);
  await server.stop();
  expect([answered, pulled, v.parse(HasThreads, events[0]?.data).threads]).toEqual([
    { status: 202, text: "" },
    [{ id, command: "stop", params: { exchanges: [id] } }],
    [{ id, path: "a.md", exchanges: [{ id, comment: "Why?", state: "doing" }] }],
  ]);
});

async function stopped(server: Server, id: string): Promise<unknown[]> {
  const answered = await answerOf(await server.ask(`/api/threads/${id}/stop`, { method: "POST" }));
  const pulled = await bodyOf(await server.tell("/commands"));
  await server.stop();
  return [answered, pulled];
}

test("Given a comment waiting, when the page stops its thread and the mod pulls, then the page gets 202 and the mod gets the stop of the comment", async () => {
  const { server, id } = await withComment();
  await server.tell("/commands");
  expect(await stopped(server, id)).toEqual([
    { status: 202, text: "" },
    [{ id, command: "stop", params: { exchanges: [id] } }],
  ]);
});

test("Given a comment done, when the page stops its thread, then it is refused with 409 and the mod gets nothing", async () => {
  const { server, id } = await withComment();
  await server.tell("/commands");
  await server.tell("/states", { method: "POST", ...json({ id, state: "done" }) });
  expect(await stopped(server, id)).toEqual([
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

test("Given a comment being done whose work asks a permission, when the page resolves its thread, then the page gets 204, the mod's wait answers with no decision, the mod gets the stop of the comment's work, and the stream tells it resolved", async () => {
  const { server, id } = await withComment();
  await doing(server, id);
  const { waited } = await asked(server, id);
  let status = 0;
  const events = await eventsOf(server, 3, async () => {
    status = (await server.ask(`/api/threads/${id}`, { method: "DELETE" })).status;
  });
  const wait = await answerOf(await waited);
  const pulled = await bodyOf(await server.tell("/commands"));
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
            {
              id,
              comment: "Why?",
              state: "doing",
              permissions: [{ ...BASH, after: 0, ended: true }],
            },
          ],
        },
      },
      { event: "resolved", data: { id } },
    ],
  ]);
});

test("Given a comment whose work has ended, when the page resolves its thread, then the mod gets nothing", async () => {
  const { server, id } = await withComment();
  await doing(server, id);
  await server.tell("/states", { method: "POST", ...json({ id, state: "done" }) });
  await server.ask(`/api/threads/${id}`, { method: "DELETE" });
  const pulled = await bodyOf(await server.tell("/commands"));
  await server.stop();
  expect(pulled).toEqual([]);
});
