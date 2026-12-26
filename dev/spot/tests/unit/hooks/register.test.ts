import { expect, test } from "bun:test";
import * as v from "valibot";
import { register } from "../../../../../plugins/spot/hooks/register";
import { THREAD_DESCRIPTION, THREAD_INPUT } from "../../../../../plugins/spot/hooks/said";
import { namesRequest, passageRequest } from "../../../../../plugins/spot/hooks/domain/translation";
import { engineFor, eventOf, resultOf, settle, type Engine } from "./engine";
import { postedTo, pull, resumeKept, spawnedEnv, started, up } from "./mod";

const SOCKET = "/home/user/.claude/plugins/data/spot-inline/0bce34a5.sock";
const DATA = "/home/user/.claude/plugins/data/spot-inline";
const SERVER = "/work/plugins/spot/server/index.ts";
const SESSION = {
  isBusy: false,
  branch: "master",
  context: { tokens: 44515, window: 1000000, percent: 4 },
};

function toasts(engine: Engine): unknown[] {
  return engine.argsOf("ui.toast").map(([text]) => text);
}

function tokenOf(engine: Engine): string {
  return v.parse(v.string(), spawnedEnv(engine, 0).SPOT_TOKEN);
}

const NOT_PUBLISHED = (token: string) =>
  `spot found SANDBOX_NAME set to lovaizu, so this session runs inside the Docker Sandbox (sbx) lovaizu. On the host, run:\n\nsbx port publish lovaizu 7612:7612\n\nThen open http://127.0.0.1:7612/#token=${token}`;

test("Given a session that starts, when spot's mod hears it, then it registers the tools start, stop, and thread, then passes the start on", async () => {
  const engine = engineFor(register);
  engine.always("tool.register", "tool.register");
  const passed: unknown[] = [];
  await engine.raise("session.start", eventOf("session.start"), (e) => passed.push(e));
  expect([engine.argsOf("tool.register"), passed]).toEqual([
    [
      [
        {
          name: "start",
          description:
            "Starts spot's server for /spot:up, or finds the one this session runs, and gives what /spot:up tells the user, for /spot:up to say in the user's language. Call it only as /spot:up says, and run /spot:up to start spot's page.",
          inputSchema: { type: "object", properties: {}, additionalProperties: false },
        },
      ],
      [
        {
          name: "stop",
          description:
            "Stops spot's server that this session runs, for /spot:dn, and gives what /spot:dn tells the user, for /spot:dn to say in the user's language. Call it only as /spot:dn says, and run /spot:dn to stop spot's page.",
          inputSchema: { type: "object", properties: {}, additionalProperties: false },
        },
      ],
      [{ name: "thread", description: THREAD_DESCRIPTION, inputSchema: THREAD_INPUT }],
    ],
    [eventOf("session.start")],
  ]);
});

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

test("Given no server running, when the user's turn starts and ends, then nothing is posted", async () => {
  const engine = await started();
  await engine.raise("turn.start", eventOf("turn.start, the user's prompt"));
  await engine.raise("turn.complete", eventOf("turn.complete, the user's prompt"));
  await settle();
  expect(engine.argsOf("http.fetch")).toEqual([]);
});

test("Given no server running, when stop runs, then it says there was nothing to stop", async () => {
  const engine = await started();
  expect(await engine.raise("tool.run mcp__spot__stop", eventOf("tool.run, stop"))).toEqual({
    result: "spot's server doesn't run in this session, so there was nothing to stop.",
  });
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

test("Given no command from the page, when the mod pulls, then it runs nothing and posts no result", async () => {
  const engine = await started();
  await up(engine);
  await pull(engine, "http.fetch, the commands, none");
  expect([
    engine.argsOf("http.fetch").filter(([url]) => url === "http://spot/commands"),
    postedTo(engine, "/results"),
  ]).toEqual([[["http://spot/commands", { socketPath: SOCKET }]], []]);
});

test("Given a pull under way, when the next pull comes, then it waits for none and asks nothing more", async () => {
  const engine = await started();
  await up(engine);
  engine.answer("http.fetch /commands", "http.fetch, the commands, none");
  engine.tick();
  engine.tick();
  await settle();
  expect(engine.argsOf("http.fetch").filter(([url]) => url === "http://spot/commands").length).toBe(
    1,
  );
});

test("Given the scripts' commands and one of no route, when the mod pulls, then each script runs with its parameters and each result goes back under its command's id", async () => {
  const engine = await started();
  await up(engine);
  engine.answer("process.run scripts/tree.ts", "process.run, scripts/tree.ts");
  engine.answer(
    "process.run scripts/file.ts",
    "process.run, scripts/file.ts",
    "process.run, scripts/file.ts refused",
  );
  engine.answer("process.run scripts/keys.ts", "process.run, scripts/keys.ts");
  await pull(engine, "http.fetch, the commands, the scripts' and one of no route");
  const runs = engine
    .argsOf("process.run")
    .filter(([argv]) => v.parse(v.array(v.string()), argv)[0] === "bun");
  expect([runs, postedTo(engine, "/results")]).toEqual([
    [
      [["bun", "/work/plugins/spot/scripts/tree.ts"], { stdin: "{}" }],
      [["bun", "/work/plugins/spot/scripts/file.ts"], { stdin: '{"path":"README.md"}' }],
      [["bun", "/work/plugins/spot/scripts/file.ts"], { stdin: '{"path":"none.md"}' }],
      [["bun", "/work/plugins/spot/scripts/keys.ts"], { stdin: "{}" }],
    ],
    expect.arrayContaining([
      { id: "42201c6c-502c-4391-9524-b3953805fc72", result: { paths: ["README.md", "calc.py"] } },
      {
        id: "53987446-eaf7-4768-b94f-a919ad77ac66",
        result: { lines: ["# Demo", "", "The answer is 41.", "It counts apples."] },
      },
      {
        id: "19620bcc-97f3-4121-a5ec-83abcf96a410",
        result: { error: resultOf("process.run, scripts/file.ts refused").stderr.trim() },
      },
      {
        id: "a2028ea4-1d13-4443-a176-c800ecc5a347",
        result: { submit: ["enter"], newline: ["shift+enter", "ctrl+j"] },
      },
      { id: "96ef7402-c8ea-46a5-9fff-90d02d270536", result: { error: 'spot: no command "nope"' } },
    ]),
  ]);
});

const TITLE = { id: 0, text: "Notes", headingLevel: 1 };
const FIRST = { id: 1, text: "It keeps each note." };
const PASSAGE = {
  language: "ja",
  form: "markdown",
  model: "sonnet",
  blocks: [TITLE, FIRST],
  whole: [TITLE, FIRST, { id: 2, text: "A pick names its lines." }],
};

const PASSAGE_ID = "5b0c3f0e-6d1a-4f43-9a51-2f0f6f3c8e21";
const HEADING_PART = { id: PASSAGE_ID, part: [{ id: 0, text: "メモ" }] };

test("Given a passage to translate, when the picked model writes its reply, then each block reaches the page once the one before it did, before the reply ends, and the answer after them", async () => {
  const engine = await started();
  await up(engine);
  const posted = () => [postedTo(engine, "/parts"), postedTo(engine, "/results")];
  const beforeEnd: unknown[] = [];
  engine.during("model.stream", () => beforeEnd.push(...posted()));
  const reached = Promise.withResolvers<void>();
  engine.during("http.fetch /parts", () => reached.promise);
  engine.answer("model.stream", "model.stream, a passage of a Markdown file, by Sonnet");
  await pull(engine, "http.fetch, the commands, a passage");
  const beforeFirstReached = posted();
  reached.resolve();
  await settle();
  const parts = [
    HEADING_PART,
    { id: PASSAGE_ID, part: [{ id: 1, text: "メモは 1 件ずつすべて保持されます。" }] },
  ];
  expect([engine.argsOf("model.stream"), beforeFirstReached, beforeEnd, posted()]).toEqual([
    [[passageRequest(PASSAGE)]],
    [[HEADING_PART], []],
    [parts, []],
    [parts, [{ id: PASSAGE_ID, result: {} }]],
  ]);
});

test("Given a passage whose reply is cut short after a block, when the mod reads it, then that block goes to the page, then why the reply broke off", async () => {
  const engine = await started();
  await up(engine);
  engine.answer(
    "model.stream",
    "model.stream, a passage of a Markdown file, cut short after its heading",
  );
  await pull(engine, "http.fetch, the commands, a passage");
  expect([postedTo(engine, "/parts"), postedTo(engine, "/results")]).toEqual([
    [HEADING_PART],
    [
      {
        id: PASSAGE_ID,
        result: { error: "spot: Claude Sonnet didn't translate the passage: aborted" },
      },
    ],
  ]);
});

test("Given a file's names to give, when the mod pulls them, then Claude Sonnet is asked, and they go to the page in the answer alone", async () => {
  const engine = await started();
  await up(engine);
  engine.answer("model.stream", "model.stream, the names of a Markdown file");
  await pull(engine, "http.fetch, the commands, the names of a file");
  const { language, form, whole } = PASSAGE;
  expect([
    engine.argsOf("model.stream"),
    postedTo(engine, "/parts"),
    postedTo(engine, "/results"),
  ]).toEqual([
    [[namesRequest({ language, form, whole })]],
    [],
    [
      {
        id: "7c9e2d14-58ab-4e06-b3f7-91d0c4a65e88",
        result: { names: [{ written: "note", name: "メモ" }] },
      },
    ],
  ]);
});

test("Given passages of no block and of a language that the page doesn't show, when the mod pulls them, then no model is asked, and each refusal goes back under its command's id", async () => {
  const engine = await started();
  await up(engine);
  await pull(
    engine,
    "http.fetch, the commands, passages of no block and of no language of the page",
  );
  expect([engine.argsOf("model.stream"), postedTo(engine, "/results")]).toEqual([
    [],
    [
      {
        id: "0d8f4b8e-37a4-4d55-8f0e-0c9b1f6a2d47",
        result: {
          error: "spot: passage failed: Error: a passage must hold a block to translate, not []",
        },
      },
      {
        id: "e2a6c1d9-4b7f-4c3e-a8d0-6f5e2b9c1a33",
        result: {
          error:
            'spot: passage failed: Error: a passage\'s "language" must be "en" or "ja", not "fr"',
        },
      },
    ],
  ]);
});

test("Given /compact from the page, when the mod pulls it, then Claude Code runs /compact and the result is no text", async () => {
  const engine = await started();
  await up(engine);
  engine.answer("command.run", "command.run, /compact");
  await pull(engine, "http.fetch, the commands, compact");
  expect([engine.argsOf("command.run"), postedTo(engine, "/results")]).toEqual([
    [[{ command: "compact" }]],
    [{ id: "8283fc32-7fde-4741-945e-636e03bf38bb", result: { text: "" } }],
  ]);
});

test("Given /clear from the page, when the mod pulls it, then Claude Code runs /clear and the result is its text", async () => {
  const engine = await started();
  await up(engine);
  engine.answer("command.run", "command.run, /clear");
  await pull(engine, "http.fetch, the commands, clear");
  expect(postedTo(engine, "/results")).toEqual([
    { id: "f6f64784-7e4f-4215-8a20-9f27592cddfd", result: { text: "" } },
  ]);
});

test("Given a session stopped by an interrupt, when /compact comes from the page, then the result is a refusal with the engine's words", async () => {
  const engine = await started();
  await up(engine);
  engine.answer("command.run", "command.run, refused after an interrupt");
  await pull(engine, "http.fetch, the commands, compact");
  expect(postedTo(engine, "/results")).toEqual([
    {
      id: "8283fc32-7fde-4741-945e-636e03bf38bb",
      result: {
        error:
          "spot: compact failed: HooksError: spot: $.command.run: the session was stopped and nobody has sent input since",
      },
    },
  ]);
});

test("Given the user's own turn, when it starts and ends, then the header shows Claude Code busy then idle and no thread hears of it", async () => {
  const engine = await started();
  await up(engine);
  await engine.raise("turn.start", eventOf("turn.start, the user's prompt"));
  await engine.raise("turn.complete", eventOf("turn.complete, the user's prompt"));
  await settle();
  expect([
    postedTo(engine, "/session")
      .slice(1)
      .map((each) => v.parse(v.object({ isBusy: v.boolean() }), each).isBusy),
    postedTo(engine, "/states"),
  ]).toEqual([[true, false, false], []]);
});

test("Given git that won't start, when the header is read again, then the user is told the header can't show the session", async () => {
  const engine = await started();
  engine.answer("process.run git", "process.run, a command that isn't installed");
  await up(engine);
  expect(toasts(engine)).toEqual([
    "spot: the page's header can't show the session: HooksError: spot: $.process.run(no-such-command-of-spot) failed to start: ENOENT: Executable not found in $PATH: \"no-such-command-of-spot\"",
  ]);
});

test("Given no server running, when the session starts, compacts or clears, then nothing is read or posted", async () => {
  const engine = await started();
  for (const name of [
    "classic.SessionStart, the session started",
    "classic.SessionStart, the conversation compacted",
    "classic.SessionStart, the conversation cleared",
  ] as const) {
    await engine.raise("classic.SessionStart", eventOf(name));
  }
  await settle();
  expect(engine.calls.filter((each) => each.call !== "tool.register")).toEqual([]);
});

test("Given the server running, when the conversation is compacted, then the header is read again and posted", async () => {
  const engine = await started();
  await up(engine);
  const before = postedTo(engine, "/session").length;
  await engine.raise(
    "classic.SessionStart",
    eventOf("classic.SessionStart, the conversation compacted"),
  );
  await settle();
  expect(postedTo(engine, "/session").length).toBe(before + 1);
});

test("Given a server kept as the session ended, when claude --resume resumes it, then the server starts again with the same address, port and token", async () => {
  const engine = await started();
  await resumeKept(engine);
  expect([engine.argsOf("store.get"), engine.argsOf("process.spawn")[0]?.[0]]).toEqual([
    [["served:5066d301-66c0-4818-a2e0-6e37a2989cd9"]],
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
  engine.answer("store.delete", "store.delete");
  await engine.raise("classic.SessionStart", eventOf("classic.SessionStart, the session resumed"));
  await settle();
  expect(toasts(engine)).toEqual([
    "spot: the server didn't start again as the session resumed: what spot kept of its server for this session isn't a token, an address and a port, not \"not a server\". Run /spot:up to start it.",
  ]);
});

test("Given the server running, when the session ends by /exit, then the store keeps the server, with the port that it took, for claude --resume", async () => {
  const engine = await started();
  await up(engine);
  engine.answer("store.set", "store.set");
  await engine.raise("session.end", eventOf("session.end, /exit"));
  expect(engine.argsOf("store.set")).toEqual([
    [
      "served:5066d301-66c0-4818-a2e0-6e37a2989cd9",
      { token: tokenOf(engine), address: "0.0.0.0", port: "7612" },
    ],
  ]);
});

test("Given the store refuses, when the session ends with the server running, then the session still ends", async () => {
  const engine = await started();
  await up(engine);
  engine.answer("store.set", "store.set, refused");
  const passed: unknown[] = [];
  await engine.raise("session.end", eventOf("session.end, the process stopped"), (e) =>
    passed.push(e),
  );
  expect(passed).toEqual([eventOf("session.end, the process stopped")]);
});

test("Given the server running, when the session ends by /clear, then nothing is kept, as the server goes on", async () => {
  const engine = await started();
  await up(engine);
  await engine.raise("session.end", eventOf("session.end, /clear"));
  expect(engine.argsOf("store.set")).toEqual([]);
});

test("Given no server running, when the session ends, then nothing is kept", async () => {
  const engine = await started();
  await engine.raise("session.end", eventOf("session.end, /exit"));
  expect(engine.argsOf("store.set")).toEqual([]);
});
