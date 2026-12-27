import { expect, test } from "bun:test";
import * as v from "valibot";
import { down } from "../../../../../plugins/spot/hooks/lifecycle";
import { eventOf, settle, type Engine } from "./engine";
import { postedTo, pull, resumeKept, spawnedEnv, started, up } from "./mod";

const SOCKET = "/home/user/.claude/plugins/data/spot-inline/0bce34a5.sock";
const DATA = "/home/user/.claude/plugins/data/spot-inline";
const SERVER = "/work/plugins/spot/server/main.ts";
const SESSION = { isBusy: false, context: { tokens: 44515, window: 1000000, percent: 4 } };

function toasts(engine: Engine): unknown[] {
  return engine.argsOf("ui.toast").map(([text]) => text);
}

function tokenOf(engine: Engine): string {
  return v.parse(v.string(), spawnedEnv(engine, 0).SPOT_TOKEN);
}

const NOT_PUBLISHED = (token: string) =>
  `spot found SANDBOX_NAME set to lovaizu, so this session runs inside the Docker Sandbox (sbx) lovaizu. On the host, run:\n\nsbx port publish lovaizu 7612:7612\n\nThen open http://127.0.0.1:7612/#token=${token}`;

test("Given SANDBOX_NAME set to a value with a space, when start runs, then it refuses, naming the value and what it accepts, and starts nothing", async () => {
  const engine = await started();
  engine.answer("env.get SANDBOX_NAME", "env.get SANDBOX_NAME, set to a value with a space");
  expect([
    await engine.raise("tool.run mcp__spot__start", eventOf("tool.run, start")),
    engine.argsOf("env.get"),
    engine.argsOf("process.spawn"),
  ]).toEqual([
    {
      deny: 'spot: SANDBOX_NAME must be the name of the Docker Sandbox (sbx) that this session runs in, of letters, digits, "_", ".", and "-", or unset outside one, not "a b"',
    },
    [["SANDBOX_NAME"]],
    [],
  ]);
});

test("Given SANDBOX_NAME set and no SPOT_ADDRESS set, when start runs and the port isn't published, then the server starts on 0.0.0.0 with a new token and the port that it picks, and the answer gives the publish command and the URL", async () => {
  const engine = await started();
  const result = await up(engine);
  const token = tokenOf(engine);
  expect([
    result,
    token,
    engine.argsOf("process.spawn"),
    engine.argsOf("clock.every"),
    postedTo(engine, "/session"),
  ]).toEqual([
    { result: NOT_PUBLISHED(token) },
    expect.stringMatching(/^[A-Za-z0-9_-]{22}$/),
    [
      [
        {
          argv: ["bun", SERVER],
          env: {
            SPOT_TOKEN: token,
            SPOT_ADDRESS: "0.0.0.0",
            SPOT_PORT: "",
            SPOT_SOCKET: SOCKET,
            SPOT_DATA: DATA,
            SPOT_WORKING: "",
          },
        },
      ],
    ],
    [[250]],
    [SESSION],
  ]);
});

test("Given SANDBOX_NAME set and SPOT_ADDRESS set to one address, when start runs, then the server starts on that address, the port isn't probed, and the answer says why the host's browser can't open the page", async () => {
  const engine = await started();
  engine.answer("env.get SPOT_ADDRESS", "env.get SPOT_ADDRESS, set to 10.0.0.2");
  const result = await up(engine);
  expect([
    result,
    engine.argsOf("http.fetch").filter(([url]) => String(url).includes("probe")),
    engine.argsOf("env.get"),
    engine.argsOf("process.spawn")[0]?.[0],
  ]).toEqual([
    {
      result: `spot found SANDBOX_NAME set to lovaizu, so this session runs inside the Docker Sandbox (sbx) lovaizu, and its server listens on 10.0.0.2 alone, as SPOT_ADDRESS sets it. The host's browser opens the page through a port published to the host only where the server listens on every address of the sandbox, 0.0.0.0 or ::. To open the page from the host, run /spot:dn, remove SPOT_ADDRESS from the env of your Claude Code settings or set it to 0.0.0.0, then start a new session and run /spot:up. Inside the sandbox, open http://127.0.0.1:7612/#token=${tokenOf(engine)}`,
    },
    [],
    [["SANDBOX_NAME"], ["SPOT_ADDRESS"]],
    {
      argv: ["bun", SERVER],
      env: {
        SPOT_TOKEN: tokenOf(engine),
        SPOT_ADDRESS: "10.0.0.2",
        SPOT_PORT: "",
        SPOT_SOCKET: SOCKET,
        SPOT_DATA: DATA,
        SPOT_WORKING: "",
      },
    },
  ]);
});

test("Given SANDBOX_NAME unset, when start runs, then the server starts on 127.0.0.1, the port isn't probed, and the answer gives the URL alone", async () => {
  const engine = await started();
  engine.answer("env.get SANDBOX_NAME", "env.get SANDBOX_NAME, unset");
  engine.answer("process.hookEnv", "process.hookEnv");
  engine.answer("process.spawn", "process.spawn, the server ready, then stopped by /stop");
  const result = await engine.raise("tool.run mcp__spot__start", eventOf("tool.run, start"));
  expect([
    result,
    spawnedEnv(engine, 0).SPOT_ADDRESS,
    engine.argsOf("http.fetch").filter(([url]) => String(url).includes("probe")),
  ]).toEqual([
    {
      result: `spot found SANDBOX_NAME unset, so this session runs outside a Docker Sandbox (sbx). Open http://127.0.0.1:7612/#token=${tokenOf(engine)}`,
    },
    "127.0.0.1",
    [],
  ]);
});

test("Given the server this session runs, when start runs again, then it gives the same URL and starts no other server", async () => {
  const engine = await started();
  await up(engine);
  engine.answer("env.get SANDBOX_NAME", "env.get SANDBOX_NAME, inside the Docker Sandbox lovaizu");
  engine.answer("http.fetch /spot-probe", "http.fetch, the probe of a port not published");
  const again = await engine.raise("tool.run mcp__spot__start", eventOf("tool.run, start"));
  expect([again, engine.argsOf("process.spawn").length]).toEqual([
    { result: NOT_PUBLISHED(tokenOf(engine)) },
    1,
  ]);
});

test("Given a server that stops before it's ready, when start runs, then it refuses with what the server wrote on its standard error", async () => {
  const engine = await started();
  expect(await up(engine, "process.spawn, a server that stops before it is ready")).toEqual({
    deny: "spot: the server didn't start: spot: SPOT_TOKEN is missing",
  });
});

test("Given a server that stops before it's ready with nothing said, when start runs, then it refuses, saying it stopped before it was ready", async () => {
  const engine = await started();
  expect(await up(engine, "process.spawn, a server that stops with nothing said")).toEqual({
    deny: "spot: the server didn't start: the server stopped before it was ready",
  });
});

test("Given bun that won't start, when start runs, then it refuses with the engine's words", async () => {
  const engine = await started();
  expect(await up(engine, "process.spawn, a command that isn't installed")).toEqual({
    deny: 'spot: the server didn\'t start: spot: $.process.spawn(no-such-command-of-spot) failed to start: ENOENT: Executable not found in $PATH: "no-such-command-of-spot"',
  });
});

test("Given the server running, when it's stopped from outside, then the pull stops and the user is told to run /spot:up again", async () => {
  const engine = await started();
  await up(engine, "process.spawn, the server ready, then stopped from outside");
  engine.stopProcesses();
  await settle();
  engine.tick();
  await settle();
  expect([
    toasts(engine),
    engine.argsOf("http.fetch").filter(([url]) => url === "http://spot/commands"),
  ]).toEqual([["spot: the server stopped. Run /spot:up to start it again."], []]);
});

test("Given the server running, when it stops after writing on its standard error, then the user is told it stopped, with what it said", async () => {
  const engine = await started();
  await up(
    engine,
    "process.spawn, the server ready, then stopped with words on its standard error",
  );
  engine.stopProcesses();
  await settle();
  expect(toasts(engine)).toEqual([
    "spot: the server stopped. Run /spot:up to start it again. It said: spot: the socket went away",
  ]);
});

test("Given no server running, when it's stopped, then it says there was nothing to stop, with nothing read first", async () => {
  const engine = await started();
  const read: string[] = [];
  expect([await down(engine.$, {}, async () => void read.push("review")), read]).toEqual([
    { result: "spot's server doesn't run in this session, so there was nothing to stop." },
    [],
  ]);
});
test("Given the server running, when stop runs, then it asks the server to stop, waits for its end, and says its port is free, telling nothing more", async () => {
  const engine = await started();
  await up(engine);
  engine.answer("http.fetch /stop", "http.fetch, a post to the server");
  engine.during("http.fetch /stop", () => engine.stopProcesses());
  const result = await engine.raise("tool.run mcp__spot__stop", eventOf("tool.run, stop"));
  expect([
    result,
    engine.argsOf("http.fetch").filter(([url]) => url === "http://spot/stop"),
    toasts(engine),
  ]).toEqual([
    {
      result:
        "spot's server stopped, and port 7612 is free. The next /spot:up goes on where you left off.",
    },
    [["http://spot/stop", { method: "POST", socketPath: SOCKET }]],
    [],
  ]);
});

test("Given the server ends before its answer to stop reaches the mod, when stop runs, then it still says the port is free", async () => {
  const engine = await started();
  await up(engine);
  engine.answer("http.fetch /stop", "http.fetch, a socket that isn't there");
  engine.during("http.fetch /stop", () => engine.stopProcesses());
  expect(await engine.raise("tool.run mcp__spot__stop", eventOf("tool.run, stop"))).toEqual({
    result:
      "spot's server stopped, and port 7612 is free. The next /spot:up goes on where you left off.",
  });
});

const STARTED = "6697d65c-624c-49d8-bcad-de4cb8968f24";
const CLEARED = "9a636d65-416b-4b07-bfc4-23c776d28e86";
const RESUMED = "ed8b19db-f753-4d9d-be89-51ba58d594be";
const RESUMED_AT_START = "5066d301-66c0-4818-a2e0-6e37a2989cd9";

function keptFor(engine: Engine, sessionId: string): unknown[] {
  return [`served:${sessionId}`, { token: tokenOf(engine), address: "0.0.0.0", port: "7612" }];
}

test("Given a server kept of the session, when claude --resume resumes it, then the server starts again with the same address, port and token, and it stays kept", async () => {
  const engine = await started();
  await resumeKept(engine);
  expect([
    engine.argsOf("store.get"),
    engine.argsOf("process.spawn")[0]?.[0],
    engine.argsOf("store.delete"),
  ]).toEqual([
    [[`served:${RESUMED_AT_START}`]],
    {
      argv: ["bun", SERVER],
      env: {
        SPOT_TOKEN: "PM0mWATtMWrk8ORqrghs0A",
        SPOT_ADDRESS: "0.0.0.0",
        SPOT_PORT: "7612",
        SPOT_SOCKET: SOCKET,
        SPOT_DATA: DATA,
        SPOT_WORKING: "",
      },
    },
    [],
  ]);
});

test("Given no server kept, when claude --resume resumes the session, then nothing starts", async () => {
  const engine = await started();
  engine.answer("store.get", "store.get, nothing kept");
  await engine.raise("classic.SessionStart", eventOf("classic.SessionStart, the session resumed"));
  await settle();
  expect([engine.argsOf("process.spawn"), toasts(engine)]).toEqual([[], []]);
});

test("Given what isn't a server kept, when claude --resume resumes the session, then the user is told why it didn't start and to run /spot:up", async () => {
  const engine = await started();
  engine.answer("store.get", "store.get, what isn't a server");
  await engine.raise("classic.SessionStart", eventOf("classic.SessionStart, the session resumed"));
  await settle();
  expect(toasts(engine)).toEqual([
    "spot: the server didn't start again as the session resumed: what spot kept of its server for this session isn't a token, an address and a port, not \"not a server\". Run /spot:up to start it.",
  ]);
});

test("Given no server running, when start runs, then the store keeps the server under the session's id once it listens, with the port that it took", async () => {
  const engine = await started();
  await up(engine);
  expect(engine.argsOf("store.set")).toEqual([keptFor(engine, STARTED)]);
});

test("Given the server running, when the session ends by /exit, which ends the server before the mod hears of it, then the store still keeps the server", async () => {
  const engine = await started();
  await up(engine, "process.spawn, the server ready, then stopped from outside");
  await engine.exit();
  expect([engine.argsOf("store.set"), engine.argsOf("store.delete")]).toEqual([
    [keptFor(engine, STARTED)],
    [],
  ]);
});

test("Given the store refuses, when start runs, then the server runs, and the user is told that claude --resume may not start it", async () => {
  const engine = await started();
  engine.answer("store.set", "store.set, refused");
  const result = await up(engine);
  expect([result, toasts(engine)]).toEqual([
    { result: NOT_PUBLISHED(tokenOf(engine)) },
    [
      "spot: claude --resume may not start this server again as it should, as what spot keeps of it wasn't written: spot: $.store.set: value is not JSON data (JSON.stringify cannot serialize BigInt.)",
    ],
  ]);
});

test("Given the server running, when a /clear gives the process another session id, then the store keeps the server under that id and no longer under the old one", async () => {
  const engine = await started();
  await up(engine);
  // Raised twice, as the id it's kept under then stays.
  for (let time = 0; time < 2; time++) {
    await engine.raise(
      "classic.SessionStart",
      eventOf("classic.SessionStart, cleared with the server running"),
    );
  }
  await settle();
  expect([engine.argsOf("store.set"), engine.argsOf("store.delete")]).toEqual([
    [keptFor(engine, STARTED), keptFor(engine, CLEARED)],
    [[`served:${STARTED}`]],
  ]);
});

test("Given the server running, when another session is resumed in the process, then the store keeps the server under that session's id and no longer under the old one", async () => {
  const engine = await started();
  await up(engine);
  await engine.raise(
    "classic.SessionStart",
    eventOf("classic.SessionStart, another session resumed in the process"),
  );
  await settle();
  expect([engine.argsOf("store.set").at(-1), engine.argsOf("store.delete")]).toEqual([
    keptFor(engine, RESUMED),
    [[`served:${STARTED}`]],
  ]);
});

test("Given the server running, when stop runs, then the store keeps it no longer", async () => {
  const engine = await started();
  await up(engine);
  engine.answer("http.fetch /stop", "http.fetch, a post to the server");
  engine.during("http.fetch /stop", () => engine.stopProcesses());
  await engine.raise("tool.run mcp__spot__stop", eventOf("tool.run, stop"));
  expect(engine.argsOf("store.delete")).toEqual([[`served:${STARTED}`]]);
});

test("Given a server that stopped on its own, when stop runs, then the store keeps it no longer", async () => {
  const engine = await started();
  await up(engine, "process.spawn, the server ready, then stopped from outside");
  engine.stopProcesses();
  await settle();
  const before = engine.argsOf("store.delete");
  await engine.raise("tool.run mcp__spot__stop", eventOf("tool.run, stop"));
  expect([before, engine.argsOf("store.delete")]).toEqual([[], [[`served:${STARTED}`]]]);
});

test("Given the store refuses, when stop runs, then it still stops, and the user is told that claude --resume may start the server again", async () => {
  const engine = await started();
  await up(engine);
  engine.answer("http.fetch /stop", "http.fetch, a post to the server");
  engine.during("http.fetch /stop", () => engine.stopProcesses());
  engine.answer("store.delete", "store.set, refused");
  const result = await engine.raise("tool.run mcp__spot__stop", eventOf("tool.run, stop"));
  expect([result, toasts(engine)]).toEqual([
    {
      result:
        "spot's server stopped, and port 7612 is free. The next /spot:up goes on where you left off.",
    },
    [
      "spot: claude --resume may start the server again, as what spot keeps of it wasn't removed: spot: $.store.set: value is not JSON data (JSON.stringify cannot serialize BigInt.)",
    ],
  ]);
});

test("Given a server that refuses to stop, when stop runs, then it says why the server didn't stop, and the server goes on", async () => {
  const engine = await started();
  await up(engine);
  engine.answerWith("http.fetch /stop", "http.fetch, a post to the server", {
    ok: false,
    status: 500,
    text: "spot: the server's socket is busy",
  });
  const result = await engine.raise("tool.run mcp__spot__stop", eventOf("tool.run, stop"));
  await pull(engine, "http.fetch, the commands, none");
  expect([result, engine.argsOf("http.fetch").at(-1)?.[0]]).toEqual([
    { deny: "spot: the server didn't stop: the server's socket is busy" },
    "http://spot/commands",
  ]);
});
