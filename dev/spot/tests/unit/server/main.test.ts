import { expect, test } from "bun:test";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";
import * as v from "valibot";
import { git, newFolder, newRepository, newClone } from "../folders";
import { PLUGIN } from "../processes";
import { ghAnswering } from "./gh";
import { freePort, runServer, settingsFor, startServer, type Server } from "./server";

const VERSION = v.parse(
  v.object({ version: v.string() }),
  JSON.parse(readFileSync(join(PLUGIN, ".claude-plugin", "plugin.json"), "utf8")),
).version;

async function answerOf(response: Response) {
  return { status: response.status, text: await response.text() };
}

type Event = { event: string | undefined; data: unknown };

function eventsIn(text: string): Event[] {
  return text
    .split("\n\n")
    .slice(0, -1)
    .filter((block) => !block.startsWith(":"))
    .map((block) => {
      const [event, data] = block.split("\n");
      const given: unknown = JSON.parse(data?.slice(6) ?? "");
      return { event: event?.slice("event: ".length), data: given };
    });
}

/** Follows the stream of events, from `ready` on, until `isEnough` of what came. */
async function follow(server: Server) {
  const leave = new AbortController();
  const response = await server.ask("/api/events", { signal: leave.signal });
  if (response.body === null) throw new Error("the events came with no body");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  async function until(isEnough: (events: Event[]) => boolean): Promise<Event[]> {
    while (!isEnough(eventsIn(text))) {
      text += decoder.decode((await reader.read()).value, { stream: true });
    }
    return eventsIn(text);
  }
  await until((events) => events.length > 0);
  return { until, leave: () => leave.abort() };
}

const told = (name: string) => (events: Event[]) => events.some(({ event }) => event === name);

const json = (value: unknown) => ({ body: JSON.stringify(value) });
const bodyOf = (response: Response): Promise<unknown> => response.json();

const ID = "2a3a4134-3756-4e58-affd-083f7b3fa585";

function keptState(top: string, threads: unknown[], view: unknown = { seen: [] }): void {
  mkdirSync(join(top, ".spot"));
  writeFileSync(join(top, ".spot", "state.json"), JSON.stringify({ threads, view }));
}

test("Given a repository with no work kept, when the server starts and the page follows its stream, then it prints ready with the page's address and the stream starts with nothing held and spot's version", async () => {
  const top = newRepository();
  const settings = settingsFor(freePort());
  const server = await startServer(top, settings);
  const events = await follow(server);
  const [ready] = await events.until(told("ready"));
  events.leave();
  const ended = await server.stop();
  expect([ready?.data, ended]).toEqual([
    expect.objectContaining({
      threads: [],
      view: { seen: [] },
      preferences: {},
      version: VERSION,
    }),
    { exitCode: 0, stdout: `ready http://127.0.0.1:${settings.SPOT_PORT}/\n`, stderr: "" },
  ]);
});

test("Given the work and the preferences that the last run kept, when the server starts, then the stream starts with them, each comment whose work hadn't ended done and failed", async () => {
  const top = newRepository();
  const settings = settingsFor(freePort());
  const exchange = { id: "t1", comment: "Why?", state: "doing" };
  keptState(top, [{ id: "t1", path: "a.md", exchanges: [exchange] }], {
    seen: ["m1"],
    picked: "a.md",
  });
  mkdirSync(settings.SPOT_DATA);
  writeFileSync(join(settings.SPOT_DATA, "preferences.json"), '{"scheme":"dark"}');
  const server = await startServer(top, settings);
  const events = await follow(server);
  const [ready] = await events.until(told("ready"));
  events.leave();
  await server.stop();
  expect(ready?.data).toEqual(
    expect.objectContaining({
      threads: [
        {
          id: "t1",
          path: "a.md",
          exchanges: [
            { ...exchange, state: "done", failed: "spot's server stopped before the work ended." },
          ],
        },
      ],
      view: { seen: ["m1"], picked: "a.md" },
      preferences: { scheme: "dark" },
    }),
  );
});

test("Given a work that the mod still runs, when the server starts, then that comment stays as it stood", async () => {
  const top = newRepository();
  const thread = { id: "t1", exchanges: [{ id: "t1", comment: "Why?", state: "doing" }] };
  keptState(top, [thread]);
  const server = await startServer(top, { ...settingsFor(freePort()), SPOT_WORKING: "t1" });
  const review = await bodyOf(await server.tell("/review"));
  await server.stop();
  expect(review).toEqual([thread]);
});

test("Given a branch with a pull request, when the server starts, then the page is told the branch and the pull request", async () => {
  const top = newRepository();
  git(top, "checkout", "-q", "-b", "feature");
  const gh = ghAnswering("an open pull request");
  const server = await startServer(top, { ...settingsFor(freePort()), PATH: gh.PATH });
  const events = await follow(server);
  const session = { isBusy: false, branch: "feature" };
  const all = await events.until((each) =>
    each.some(({ data }) => JSON.stringify(data).includes('"pullRequest"')),
  );
  events.leave();
  await server.stop();
  expect(JSON.stringify(all.at(-1)?.data)).toContain(
    JSON.stringify({
      ...session,
      pullRequest: { number: 329, url: "https://github.com/lovaizu/ccpm/pull/329", state: "open" },
    }).slice(1, -1),
  );
});

test("Given the page's address, when the browser opens it, then it gets the page as built", async () => {
  const server = await startServer(newRepository());
  const read = await answerOf(await fetch(`${server.page}/`));
  await server.stop();
  expect(read).toEqual({
    status: 200,
    text: readFileSync(join(PLUGIN, "dist", "index.html"), "utf8"),
  });
});

test("Given a repository, when the page asks for the tree, a file, the keys, an image, and an HTML file's address and its file, then each is answered from the repository", async () => {
  const top = newRepository();
  writeFileSync(join(top, "a.md"), "one\n");
  writeFileSync(join(top, "a.svg"), "<svg/>");
  writeFileSync(join(top, "a.html"), "<p>a</p>");
  const home = newFolder();
  const server = await startServer(top, { ...settingsFor(freePort()), HOME: home });
  const tree = await bodyOf(await server.ask("/api/tree"));
  const file = await bodyOf(await server.ask("/api/file?path=a.md"));
  const keys = await bodyOf(await server.ask("/api/keys"));
  const image = await answerOf(await server.ask("/api/images/a.svg"));
  const { address } = v.parse(
    v.object({ address: v.string() }),
    await bodyOf(await server.ask("/api/html?path=a.html")),
  );
  const html = await answerOf(await fetch(`${server.page}${address}`));
  await server.stop();
  expect([tree, file, keys, image, html.status, html.text.endsWith("a</p>")]).toEqual([
    { paths: ["a.html", "a.md", "a.svg"] },
    { lines: ["one"] },
    { submit: ["enter"], newline: ["shift+enter", "ctrl+j"] },
    { status: 200, text: "<svg/>" },
    200,
    true,
  ]);
});

test("Given a branch with a pull request that changes a file, when the page asks for its files and a diff, then it gets them", async () => {
  const { top, base } = newClone({ "a.txt": "one\n" });
  writeFileSync(join(top, "a.txt"), "two\n");
  const gh = ghAnswering("an open pull request");
  const server = await startServer(top, { ...settingsFor(freePort()), PATH: gh.PATH });
  const listed = await bodyOf(await server.ask("/api/pull-request"));
  const diff = await bodyOf(await server.ask(`/api/diff?base=${base}&path=a.txt`));
  await server.stop();
  expect([listed, diff]).toEqual([
    { base, paths: ["a.txt"] },
    {
      diff: "diff --git a/a.txt b/a.txt\nindex 5626abf..f719efd 100644\n--- a/a.txt\n+++ b/a.txt\n@@ -1 +1 @@\n-one\n+two\n",
      sides: { old: "one\n", new: "two\n" },
    },
  ]);
});

test("Given the user's preferences and where they stand, when the page sends them, then each is kept on disk and the mod gets the workers' model", async () => {
  const top = newRepository();
  const server = await startServer(top);
  const patched = await answerOf(
    await server.ask("/api/preferences", { method: "PATCH", ...json({ model: "opus" }) }),
  );
  const put = await server.ask("/api/view", { method: "PUT", ...json({ seen: ["a"] }) });
  const model = await bodyOf(await server.tell("/model"));
  await server.stop();
  expect([
    patched,
    put.status,
    model,
    JSON.parse(readFileSync(join(server.data, "preferences.json"), "utf8")),
    JSON.parse(readFileSync(join(top, ".spot", "state.json"), "utf8")),
  ]).toEqual([
    { status: 200, text: '{"model":"opus"}' },
    204,
    { model: "opus" },
    { model: "opus" },
    { threads: [], view: { seen: ["a"] } },
  ]);
});

test("Given two servers on one data folder, when each changes another preference, then both are kept", async () => {
  const first = await startServer(newRepository());
  const second = await startServer(newRepository(), {
    ...settingsFor(freePort()),
    SPOT_DATA: first.data,
  });
  await first.ask("/api/preferences", { method: "PATCH", ...json({ scheme: "dark" }) });
  await second.ask("/api/preferences", { method: "PATCH", ...json({ files: 300 }) });
  const kept: unknown = JSON.parse(readFileSync(join(first.data, "preferences.json"), "utf8"));
  await first.stop();
  await second.stop();
  expect(kept).toEqual({ scheme: "dark", files: 300 });
});

test("Given a preferences.json that breaks while the server runs, when the page and the mod ask for the preferences, then each is refused, naming the file, and the server runs on", async () => {
  const server = await startServer(newRepository());
  const file = join(server.data, "preferences.json");
  mkdirSync(server.data);
  writeFileSync(file, "{");
  const refusals = [
    await answerOf(await server.ask("/api/events")),
    await answerOf(
      await server.ask("/api/preferences", { method: "PATCH", ...json({ model: "opus" }) }),
    ),
    await answerOf(await server.tell("/model")),
  ];
  const left = readFileSync(file, "utf8");
  const ended = await server.stop();
  const refusal = {
    status: 500,
    text: `spot: the preferences can't be used: Error: ${file} can't be read: it must be JSON. Fix the file or remove it`,
  };
  expect([refusals, left, ended.exitCode]).toEqual([[refusal, refusal, refusal], "{", 0]);
});

test("Given a preferences.json that isn't JSON, when the server starts, then it exits with 2, naming the file and the fix", async () => {
  const settings = settingsFor(freePort());
  const file = join(settings.SPOT_DATA, "preferences.json");
  mkdirSync(settings.SPOT_DATA);
  writeFileSync(file, "{");
  expect(await runServer(newRepository(), settings)).toEqual({
    exitCode: 2,
    stdout: "",
    stderr: `spot: ${file} can't be read: it must be JSON. Fix the file or remove it, then run /spot:up again\n`,
  });
});

const BASH = { request: "p1", tool: "Bash", input: { command: "touch made.txt" } };

const hasCard = (events: Event[]) =>
  events.some(({ data }) => JSON.stringify(data).includes('"permissions"'));

test("Given a comment, when it goes its way through the page and the mod, then each request of both is answered and the page is told each step", async () => {
  const top = newRepository();
  const server = await startServer(top);
  const events = await follow(server);
  const comment = { id: ID, command: "comment", params: { path: "a.md", comment: "Why?" } };
  const statuses = [
    (await server.ask("/api/commands", { method: "POST", ...json(comment) })).status,
  ];
  const pulled = await bodyOf(await server.tell("/commands"));
  const post = async (path: string, value: unknown) => {
    statuses.push((await server.tell(path, { method: "POST", ...json(value) })).status);
  };
  await post("/states", { id: ID, state: "doing" });
  await post("/messages", { id: ID, text: "Looking." });
  await post("/parts", { id: ID, part: [] });
  await post("/results", { id: ID, result: { taken: true } });
  await post("/session", { isBusy: true });
  const waited = server.tell("/permissions", { method: "POST", ...json({ id: ID, ...BASH }) });
  await events.until(hasCard);
  statuses.push(
    (
      await server.ask("/api/permissions", {
        method: "POST",
        ...json({ id: ID, request: "p1", decision: "allow" }),
      })
    ).status,
  );
  const wait = await answerOf(await waited);
  await post("/permission-ends", { id: ID, request: "p1" });
  statuses.push((await server.ask(`/api/threads/${ID}/stop`, { method: "POST" })).status);
  const stop = await bodyOf(await server.tell("/commands"));
  await post("/endings", { id: ID, stopped: true });
  statuses.push((await server.ask(`/api/threads/${ID}`, { method: "DELETE" })).status);
  const all = await events.until(told("resolved"));
  events.leave();
  await server.stop();
  expect([statuses, pulled, wait, stop, new Set(all.map(({ event }) => event))]).toEqual([
    [202, 204, 204, 204, 204, 204, 202, 204, 202, 204, 204],
    [comment],
    { status: 200, text: '{"decision":"allow"}' },
    [{ id: ID, command: "stop", params: { exchanges: [ID] } }],
    new Set(["ready", "thread", "part", "result", "session", "resolved"]),
  ]);
});

test("Given a file of the repository, when it is written, then the stream tells the page it changed", async () => {
  const top = newRepository();
  const server = await startServer(top);
  const events = await follow(server);
  writeFileSync(join(top, "a.md"), "x");
  const all = await events.until(told("changed"));
  events.leave();
  await server.stop();
  expect(all.find(({ event }) => event === "changed")?.data).toEqual({ path: "a.md" });
});

test("Given the server running, when its socket is looked at and the mod stops it, then the socket is the user's alone while it runs, and gone once it ends with 0", async () => {
  const server = await startServer(newRepository());
  const mode = statSync(server.socket).mode & 0o777;
  const ended = await server.stop();
  expect([mode, ended.exitCode, existsSync(server.socket)]).toEqual([0o600, 0, false]);
});

test("Given a run that crashed and left its socket file, when the server starts again, then it starts and answers the mod", async () => {
  const top = newRepository();
  const settings = settingsFor(freePort());
  await (await startServer(top, settings)).crash();
  const left = existsSync(settings.SPOT_SOCKET);
  const server = await startServer(top, settings);
  const review = await bodyOf(await server.tell("/review"));
  await server.stop();
  expect([left, review]).toEqual([true, []]);
});

test("Given files of the repository, when a part of one is asked, as to seek a video, then only that part comes, and a file of a type no browser knows is named", async () => {
  const top = newRepository();
  writeFileSync(join(top, "a.html"), "<video src=a.mp4></video>");
  writeFileSync(join(top, "a.mp4"), "0123456789");
  writeFileSync(join(top, "a.png"), "0123456789");
  writeFileSync(join(top, "data"), "0123456789");
  const server = await startServer(top);
  const { address } = v.parse(
    v.object({ address: v.string() }),
    await bodyOf(await server.ask("/api/html?path=a.html")),
  );
  const part = { headers: { Range: "bytes=2-4" } };
  const beside = (name: string) =>
    fetch(`${server.page}${address.replace(/a\.html$/, name)}`, part);
  const answers = [
    await beside("a.mp4"),
    await beside("data"),
    await server.ask("/api/images/a.png", part),
  ];
  const given = await Promise.all(
    answers.map(async (response) => [
      response.status,
      await response.text(),
      response.headers.get("content-disposition"),
    ]),
  );
  await server.stop();
  expect(given).toEqual([
    [206, "234", null],
    [206, "234", 'filename="data"'],
    [206, "234", null],
  ]);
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
