import { expect, test } from "bun:test";
import { reportText } from "../../../../../plugins/spot/hooks/commands";
import { HANDOFF } from "../../../../../plugins/spot/hooks/handoff";
import { interimAsk } from "../../../../../plugins/spot/hooks/interim";
import { register } from "../../../../../plugins/spot/hooks/register";
import { translateRequest } from "../../../../../plugins/spot/hooks/translate";
import { engineFor, eventOf, nextOf, resultOf, settle, type CallName, type Engine } from "./engine";
import { postedTo, pull, started, up } from "./mod";

const SOCKET = "/home/user/.claude/plugins/data/spot-inline/0bce34a5.sock";
const DATA = "/home/user/.claude/plugins/data/spot-inline";
const SERVER = "/work/plugins/spot/server/index.ts";
// The comments and replies of the records, by their command's id.
const QUESTION = "16327cd5-aec0-48d6-8720-7627ac96265f";
const HANDED = "a13adb8c-d358-43a8-af36-8b7c5037746a";
const CHANGE = "86687345-1ea2-45c0-9f33-d5d7cb3a07f5";
const REPLY = "97fc6cf3-7eac-4c5a-98f1-7502488fba67";
const INTERRUPTED = "1c0f621b-c86f-4ab1-996f-60c0172fabad";
// The subagent that the main loop of the record started.
const SUBAGENT = "a886c21a08b363afd";
const SESSION = {
  isBusy: false,
  branch: "master",
  context: { tokens: 44515, window: 1000000, percent: 4 },
};

/** The text of each notice that spot showed the user, in order. */
function toasts(engine: Engine): unknown[] {
  return engine.argsOf("ui.toast").map(([text]) => text);
}

/** The token that the server was started with. */
function tokenOf(engine: Engine): string {
  const spawned = engine.argsOf("process.spawn")[0]?.[0] as
    | { env: { SPOT_TOKEN: string } }
    | undefined;
  return spawned?.env.SPOT_TOKEN ?? "";
}

const NOT_PUBLISHED = (token: string) =>
  `spot found SANDBOX_NAME set to lovaizu, so this session runs inside the Docker Sandbox (sbx) lovaizu. On the host, run:\n\nsbx port publish lovaizu 7612:7612\n\nThen open http://127.0.0.1:7612/#token=${token}`;

test("Given a session that starts, when spot's mod hears it, then it registers the tools start and stop, then passes the start on", async () => {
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
            "Starts spot's server for /spot:up, or finds the one this session runs, and gives what /spot:up tells the user, for /spot:up to say in the user's language. Call it only as /spot:up says.",
          inputSchema: { type: "object", properties: {}, additionalProperties: false },
        },
      ],
      [
        {
          name: "stop",
          description:
            "Stops spot's server that this session runs, for /spot:dn, and gives what /spot:dn tells the user, for /spot:dn to say in the user's language. Call it only as /spot:dn says.",
          inputSchema: { type: "object", properties: {}, additionalProperties: false },
        },
      ],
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
  const spawned = engine.argsOf("process.spawn")[0]?.[0] as { env: Record<string, string> };
  expect([
    result,
    spawned.env.SPOT_ADDRESS,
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
  const runs = engine.argsOf("process.run").filter(([argv]) => (argv as string[])[0] === "bun");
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

test("Given a block to translate, when the mod pulls it, then Haiku translates it, and its translation goes back under the command's id", async () => {
  const engine = await started();
  await up(engine);
  engine.answer("model.complete", "model.complete, English into Japanese");
  await pull(engine, "http.fetch, the commands, a translation");
  expect([engine.argsOf("model.complete"), postedTo(engine, "/results")]).toEqual([
    [
      [
        translateRequest({
          text: "Run `tidy --check` to see what [tidy](https://example.com/tidy) would change,\nwithout writing any file.",
          language: "ja",
          form: "markdown",
        }),
      ],
    ],
    [
      {
        id: "5b0c3f0e-6d1a-4f43-9a51-2f0f6f3c8e21",
        result: { text: resultOf("model.complete, English into Japanese").text },
      },
    ],
  ]);
});

test("Given a block whose translation is cut short, when the mod pulls it, then the refusal that names the reason goes back under the command's id", async () => {
  const engine = await started();
  await up(engine);
  engine.answer("model.complete", "model.complete, cut short");
  await pull(engine, "http.fetch, the commands, a translation");
  expect(postedTo(engine, "/results")).toEqual([
    {
      id: "5b0c3f0e-6d1a-4f43-9a51-2f0f6f3c8e21",
      result: { error: "spot: Haiku didn't translate the block: aborted" },
    },
  ]);
});

test("Given translations of no text and of a language that the page doesn't show, when the mod pulls them, then no model is asked, and each refusal goes back under its command's id", async () => {
  const engine = await started();
  await up(engine);
  await pull(
    engine,
    "http.fetch, the commands, translations of no text and of no language of the page",
  );
  expect([engine.argsOf("model.complete"), postedTo(engine, "/results")]).toEqual([
    [],
    [
      {
        id: "0d8f4b8e-37a4-4d55-8f0e-0c9b1f6a2d47",
        result: {
          error:
            'spot: translate failed: Error: a translation\'s "text" must be the block to translate',
        },
      },
      {
        id: "e2a6c1d9-4b7f-4c3e-a8d0-6f5e2b9c1a33",
        result: {
          error: 'spot: translate failed: Error: a translation\'s "language" must be "en" or "ja"',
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

/** Has the mod pull the comment `pulled` while Claude Code is idle, its turn starting as it's submitted. */
async function commentWhileIdle(
  engine: Engine,
  pulled: CallName,
  turn: Parameters<typeof eventOf>[0],
) {
  engine.answer("prompt.submit", "prompt.submit, taken");
  engine.during("prompt.submit", () => engine.raise("turn.start", eventOf(turn)));
  await pull(engine, pulled);
}

test("Given Claude Code idle, when a comment comes from the page, then it goes to the session as its prompt, its turn runs, and the page hears it was submitted and running", async () => {
  const engine = await started();
  await up(engine);
  await commentWhileIdle(
    engine,
    "http.fetch, the commands, a comment",
    "turn.start, a comment of spot's",
  );
  expect([
    engine.argsOf("prompt.submit"),
    postedTo(engine, "/progress"),
    postedTo(engine, "/results"),
    postedTo(engine, "/session").at(-1),
    engine.argsOf("model.fork"),
  ]).toEqual([
    [
      [
        {
          text: `A comment from spot on README.md, line 3 (${QUESTION}):\n\nWhy does this line say 41?`,
        },
      ],
    ],
    [{ id: QUESTION, progress: "running" }],
    [{ id: QUESTION, result: { submitted: true } }],
    { ...SESSION, isBusy: true },
    [],
  ]);
});

/** Gives what spot's hook of `event` passes on of `e`, as a comment of the page's turn runs. */
async function passedOn(event: string, e: unknown): Promise<unknown[]> {
  const engine = await started();
  await up(engine);
  await commentWhileIdle(
    engine,
    "http.fetch, the commands, a comment",
    "turn.start, a comment of spot's",
  );
  const passed: unknown[] = [];
  await engine.raise(event, e, (given) => passed.push(given));
  return passed;
}

test("Given a comment in the session, when its prompt passes spot's hook, then it carries HANDOFF beside it", async () => {
  expect(await passedOn("prompt.submit", eventOf("prompt.submit, a comment of spot's"))).toEqual([
    { ...eventOf("prompt.submit, a comment of spot's"), context: [HANDOFF] },
  ]);
});

test("Given a comment in the session, when the user's own prompt passes spot's hook, then it passes as it came", async () => {
  expect(await passedOn("prompt.submit", eventOf("prompt.submit, the user's prompt"))).toEqual([
    eventOf("prompt.submit, the user's prompt"),
  ]);
});

test("Given a comment's turn running, when it ends with Claude Code's answer, then the page gets the answer under the comment's id and the header shows Claude Code idle", async () => {
  const engine = await started();
  await up(engine);
  await commentWhileIdle(
    engine,
    "http.fetch, the commands, a comment",
    "turn.start, a comment of spot's",
  );
  await engine.raise("turn.complete", eventOf("turn.complete, a comment of spot's"));
  await settle();
  expect([postedTo(engine, "/answers"), postedTo(engine, "/session").slice(-2)]).toEqual([
    [{ id: QUESTION, answer: eventOf("turn.complete, a comment of spot's").answer }],
    [SESSION, SESSION],
  ]);
});

test("Given a comment's turn running, when the user interrupts it, then the page hears it was interrupted", async () => {
  const engine = await started();
  await up(engine);
  await commentWhileIdle(
    engine,
    "http.fetch, the commands, a comment interrupted",
    "turn.start, a comment of spot's interrupted",
  );
  await engine.raise("turn.complete", eventOf("turn.complete, a comment of spot's interrupted"));
  await settle();
  expect(postedTo(engine, "/answers")).toEqual([{ id: INTERRUPTED, interrupted: true }]);
});

test("Given a comment's turn running, when it ends with no text, then the page gets why it ended as the answer", async () => {
  const engine = await started();
  await up(engine);
  await commentWhileIdle(
    engine,
    "http.fetch, the commands, a comment",
    "turn.start, a comment of spot's",
  );
  await engine.raise(
    "turn.complete",
    eventOf("turn.complete, a comment of spot's", { answer: "" }),
  );
  await settle();
  expect(postedTo(engine, "/answers")).toEqual([
    { id: QUESTION, answer: "spot: the turn ended without an answer, by answer." },
  ]);
});

test("Given a comment's turn running, when an error ends it, then the page hears it failed", async () => {
  const engine = await started();
  await up(engine);
  await commentWhileIdle(
    engine,
    "http.fetch, the commands, a comment",
    "turn.start, a comment of spot's",
  );
  await engine.raise(
    "turn.complete",
    eventOf("turn.complete, a comment of spot's", { reason: "error", answer: "" }),
  );
  await settle();
  expect(postedTo(engine, "/answers")).toEqual([
    { id: QUESTION, failed: "spot: an error ended Claude Code's turn." },
  ]);
});

test("Given a comment's turn running, when the model refuses to go on, then the page hears it failed", async () => {
  const engine = await started();
  await up(engine);
  await commentWhileIdle(
    engine,
    "http.fetch, the commands, a comment",
    "turn.start, a comment of spot's",
  );
  await engine.raise(
    "turn.complete",
    eventOf("turn.complete, a comment of spot's", {
      reason: "refusal",
      answer: "",
      refusal: { category: null, explanation: null },
    }),
  );
  await settle();
  expect(postedTo(engine, "/answers")).toEqual([
    { id: QUESTION, failed: "spot: the model refused to go on with the turn." },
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
      .map((each) => (each as { isBusy: boolean }).isBusy),
    postedTo(engine, "/progress"),
    postedTo(engine, "/answers"),
  ]).toEqual([[true, false, false], [], []]);
});

/** Has the mod take the question of the record that Claude Code hands to a background subagent. */
async function handOn(engine: Engine): Promise<unknown[]> {
  await commentWhileIdle(
    engine,
    "http.fetch, the commands, a question to hand on",
    "turn.start, a comment of spot's that a subagent answers",
  );
  const given: unknown[] = [];
  const spawned = await engine.raise(
    "agent.spawn",
    eventOf("agent.spawn, the main loop's", { background: false }),
    (e) => {
      given.push(e);
      return nextOf("agent.spawn");
    },
  );
  return [spawned, given];
}

test("Given a comment's turn running, when the main loop starts a subagent, then it runs in the background whatever the call asked", async () => {
  const engine = await started();
  await up(engine);
  expect(await handOn(engine)).toEqual([
    nextOf("agent.spawn"),
    [eventOf("agent.spawn, the main loop's", { background: true })],
  ]);
});

/**
 * Raises the report `name` of the record as that of the subagent of the record, with the fields of
 * `more`, then has the mod pull the page's commands, none, as it does after the hook, and gives
 * what spot's hook gave and each report that it passed on to the main loop.
 */
async function report(
  engine: Engine,
  name: Parameters<typeof eventOf>[0],
  more: Record<string, unknown> = {},
): Promise<{ result: unknown; delivered: unknown[] }> {
  const delivered: unknown[] = [];
  const result = await engine.raise(
    "agent.report",
    eventOf(name, { agentId: SUBAGENT, ...more }),
    (e) => {
      delivered.push(e);
      return nextOf("agent.report");
    },
  );
  await pull(engine, "http.fetch, the commands, none");
  return { result, delivered };
}

/**
 * Raises the report of the record, and expects that it goes on to the main loop as it came, and
 * that no thread hears of it.
 */
async function expectPassedOn(engine: Engine): Promise<void> {
  const reported = await report(engine, "agent.report, the subagent");
  const given = eventOf("agent.report, the subagent", { agentId: SUBAGENT });
  expect([postedTo(engine, "/answers"), reported]).toEqual([
    [],
    { result: nextOf("agent.report"), delivered: [given] },
  ]);
}

const GIVEN = { consumed: "spot gives the report to the session in a turn of its own" };
const UNFINISHED = { consumed: "spot showed in the comment's thread how the subagent ended" };

// The prompt of the question of the record that Claude Code hands on, as the mod submits it.
const HANDED_PROMPT = `A comment from spot on README.md, line 4 (${HANDED}):\n\nPlease hand this question to one subagent with the Agent tool, run_in_background true, and end your turn at once with one sentence saying so: what might be counted here?`;
const REPORT = eventOf("agent.report, the subagent").text;
// The prompt that brings the session the report of the record on the question handed on.
const REPORT_PROMPT = reportText(HANDED, HANDED_PROMPT, REPORT);
// The turn that the session takes on the report, as Claude Code frames a plugin's prompt.
const REPORT_TURN = "5b0f3c2e-6a4d-4f1e-9c7a-2d8e1f0a3b4c";
const REPORT_ANSWER = "It counts apples, and 41 is how many.";

/**
 * Has the question of the record handed to a subagent, its turn end, and the subagent report, the
 * session taking the report's prompt while idle, its turn starting as it's submitted.
 */
async function reportInSession(engine: Engine): Promise<void> {
  await handOn(engine);
  await engine.raise(
    "turn.complete",
    eventOf("turn.complete, a comment of spot's handed to a subagent"),
  );
  engine.answer("prompt.submit", "prompt.submit, taken");
  engine.during("prompt.submit", () =>
    engine.raise(
      "turn.start",
      eventOf("turn.start, a comment of spot's", {
        text: `The spot plugin sent a message:\n${REPORT_PROMPT}`,
        turnId: REPORT_TURN,
      }),
    ),
  );
  await report(engine, "agent.report, the subagent");
}

test("Given a question handed to a subagent, when the turn ends with its sentence and the subagent then reports, then the page gets the sentence as the handoff, and the report goes to the session as a prompt with the comment, in place of the thread", async () => {
  const engine = await started();
  await up(engine);
  await handOn(engine);
  await engine.raise(
    "turn.complete",
    eventOf("turn.complete, a comment of spot's handed to a subagent"),
  );
  await engine.raise("turn.start", eventOf("turn.start, the subagent"));
  await engine.raise("turn.complete", eventOf("turn.complete, the subagent"));
  await settle();
  engine.answer("prompt.submit", "prompt.submit, taken");
  const reported = await report(engine, "agent.report, the subagent");
  expect([
    postedTo(engine, "/handoffs"),
    engine.argsOf("prompt.submit").slice(1),
    postedTo(engine, "/answers"),
    reported,
  ]).toEqual([
    [
      {
        id: HANDED,
        handoff: eventOf("turn.complete, a comment of spot's handed to a subagent").answer,
      },
    ],
    [[{ text: REPORT_PROMPT }]],
    [],
    { result: GIVEN, delivered: [] },
  ]);
});

test("Given a question handed to a subagent and Claude Code idle, when the subagent reports, then the hook returns without submitting the report, the mod's next pull submits it to the session, and the thread shows no failure", async () => {
  const engine = await started();
  await up(engine);
  await handOn(engine);
  await engine.raise(
    "turn.complete",
    eventOf("turn.complete, a comment of spot's handed to a subagent"),
  );
  const reported = await engine.raise(
    "agent.report",
    eventOf("agent.report, the subagent", { agentId: SUBAGENT }),
    () => nextOf("agent.report"),
  );
  await settle();
  const before = engine.argsOf("prompt.submit").length;
  engine.answer("prompt.submit", "prompt.submit, taken");
  await pull(engine, "http.fetch, the commands, none");
  expect([
    reported,
    before,
    engine.argsOf("prompt.submit").slice(1),
    postedTo(engine, "/answers"),
  ]).toEqual([GIVEN, 1, [[{ text: REPORT_PROMPT }]], []]);
});

test("Given a subagent's report in the session, when its prompt passes spot's hook, then it carries HANDOFF beside it", async () => {
  const engine = await started();
  await up(engine);
  await reportInSession(engine);
  const passed: unknown[] = [];
  const submitted = eventOf("prompt.submit, a comment of spot's", { text: REPORT_PROMPT });
  await engine.raise("prompt.submit", submitted, (given) => passed.push(given));
  expect(passed).toEqual([{ ...submitted, context: [HANDOFF] }]);
});

test("Given a subagent's report in the session, when the session ends that turn with its answer, then the page gets that answer under the comment's id", async () => {
  const engine = await started();
  await up(engine);
  await reportInSession(engine);
  await engine.raise(
    "turn.complete",
    eventOf("turn.complete, a comment of spot's", { turnId: REPORT_TURN, answer: REPORT_ANSWER }),
  );
  await settle();
  expect([postedTo(engine, "/progress").at(-1), postedTo(engine, "/answers")]).toEqual([
    { id: HANDED, progress: "running" },
    [{ id: HANDED, answer: REPORT_ANSWER }],
  ]);
});

test("Given a subagent's report in the session, when the session asks the user to choose in that turn, then the card goes to the comment's thread", async () => {
  const engine = await started();
  await up(engine);
  await reportInSession(engine);
  const asked = eventOf("tool.call, AskUserQuestion of the main loop");
  void engine.raise("tool.call AskUserQuestion", asked, () => new Promise(() => {}));
  await settle();
  expect(postedTo(engine, "/questions")).toEqual([{ id: HANDED, questions: asked.questions }]);
});

test("Given a subagent's report in the session, when the session hands the comment to another subagent in that turn and it reports, then that report goes to the session as the comment's too", async () => {
  const engine = await started();
  await up(engine);
  await reportInSession(engine);
  const given: unknown[] = [];
  await engine.raise(
    "agent.spawn",
    eventOf("agent.spawn, the main loop's", { background: false }),
    (e) => {
      given.push(e);
      return { ...nextOf("agent.spawn"), agentId: "a0f1e2d3c4b5a6978" };
    },
  );
  await engine.raise(
    "turn.complete",
    eventOf("turn.complete, a comment of spot's handed to a subagent", { turnId: REPORT_TURN }),
  );
  await settle();
  engine.answer("prompt.submit", "prompt.submit, taken");
  await report(engine, "agent.report, the subagent", { agentId: "a0f1e2d3c4b5a6978" });
  expect([given, postedTo(engine, "/answers"), engine.argsOf("prompt.submit").at(-1)]).toEqual([
    [eventOf("agent.spawn, the main loop's", { background: true })],
    [],
    [{ text: REPORT_PROMPT }],
  ]);
});

test("Given a question handed to a subagent and a change's turn running, when the subagent reports, then its prompt waits until the change's turn ends, and the change's thread gets only its own turn's answer", async () => {
  const engine = await started();
  await up(engine);
  await handOn(engine);
  engine.answer("prompt.submit", "prompt.submit, taken");
  engine.during("prompt.submit", () =>
    engine.raise("turn.start", eventOf("turn.start, a change of spot's")),
  );
  await pull(engine, "http.fetch, the commands, a change");
  await engine.raise(
    "turn.complete",
    eventOf("turn.complete, a comment of spot's handed to a subagent"),
  );
  await settle();
  await report(engine, "agent.report, the subagent");
  const before = engine.argsOf("prompt.submit").length;
  engine.answer("prompt.submit", "prompt.submit, taken");
  await engine.raise("turn.complete", eventOf("turn.complete, a change of spot's"));
  await settle();
  expect([before, engine.argsOf("prompt.submit").at(-1), postedTo(engine, "/answers")]).toEqual([
    2,
    [{ text: REPORT_PROMPT }],
    [{ id: CHANGE, answer: eventOf("turn.complete, a change of spot's").answer }],
  ]);
});

test("Given a subagent's report waiting, when the session refuses its prompt, then the comment's thread shows it failed, with why", async () => {
  const engine = await started();
  await up(engine);
  await handOn(engine);
  await engine.raise(
    "turn.complete",
    eventOf("turn.complete, a comment of spot's handed to a subagent"),
  );
  engine.answer("prompt.submit", "prompt.submit, dropped after an interrupt");
  await report(engine, "agent.report, the subagent");
  expect(postedTo(engine, "/answers")).toEqual([
    {
      id: HANDED,
      failed:
        "spot: Claude Code didn't take the report: the session was stopped and nobody has sent input since",
    },
  ]);
});

test("Given a question handed to a subagent, when the subagent is stopped, then the page hears it was interrupted, and neither the session nor the main loop gets the report", async () => {
  const engine = await started();
  await up(engine);
  await handOn(engine);
  const reported = await report(engine, "agent.report, the subagent stopped");
  expect([postedTo(engine, "/answers"), engine.argsOf("prompt.submit").length, reported]).toEqual([
    [{ id: HANDED, interrupted: true }],
    1,
    { result: UNFINISHED, delivered: [] },
  ]);
});

test("Given a question handed to a subagent, when it fails, then the page hears it failed, and the session doesn't get the report", async () => {
  const engine = await started();
  await up(engine);
  await handOn(engine);
  await report(engine, "agent.report, the subagent", { status: "failed", text: "Reading" });
  expect([postedTo(engine, "/answers"), engine.argsOf("prompt.submit").length]).toEqual([
    [{ id: HANDED, failed: "spot: the subagent that worked on it failed." }],
    1,
  ]);
});

test("Given a question handed to a subagent and the server stopped since, when the subagent reports, then the report goes on to the main loop as it came", async () => {
  const engine = await started();
  await up(engine, "process.spawn, the server ready, then stopped from outside");
  await handOn(engine);
  engine.stopProcesses();
  await settle();
  await expectPassedOn(engine);
});

test("Given a question handed to a subagent, when the turn that handed it on is interrupted, then the page gets no handoff", async () => {
  const engine = await started();
  await up(engine);
  await handOn(engine);
  const turnId = eventOf("turn.start, a comment of spot's that a subagent answers").turnId;
  await engine.raise(
    "turn.complete",
    eventOf("turn.complete, a comment of spot's interrupted", { turnId }),
  );
  await settle();
  expect([postedTo(engine, "/handoffs"), postedTo(engine, "/answers")]).toEqual([[], []]);
});

test("Given a question handed to a subagent, when the turn that handed it on ends with spaces alone, then the page gets no handoff", async () => {
  const engine = await started();
  await up(engine);
  await handOn(engine);
  await engine.raise(
    "turn.complete",
    eventOf("turn.complete, a comment of spot's handed to a subagent", { answer: " " }),
  );
  await settle();
  expect(postedTo(engine, "/handoffs")).toEqual([]);
});

test("Given a subagent that no comment of the page handed on, when it ends and reports, then no thread hears of it, and the report goes on to the main loop as it came", async () => {
  const engine = await started();
  await up(engine);
  await engine.raise("turn.complete", eventOf("turn.complete, the subagent"));
  await expectPassedOn(engine);
});

test("Given no comment of the page in the session, when the main loop starts a subagent, then the call passes as it came", async () => {
  const engine = await started();
  await up(engine);
  const given: unknown[] = [];
  await engine.raise("agent.spawn", eventOf("agent.spawn, the main loop's"), (e) => given.push(e));
  expect(given).toEqual([eventOf("agent.spawn, the main loop's")]);
});

test("Given a comment submitted whose turn hasn't started, when a subagent starts, then the call passes as it came", async () => {
  const engine = await started();
  await up(engine);
  engine.answer("prompt.submit", "prompt.submit, taken");
  await pull(engine, "http.fetch, the commands, a comment");
  const given: unknown[] = [];
  await engine.raise("agent.spawn", eventOf("agent.spawn, the main loop's"), (e) => given.push(e));
  expect([given, postedTo(engine, "/progress")]).toEqual([
    [eventOf("agent.spawn, the main loop's")],
    [{ id: QUESTION, progress: "waiting" }],
  ]);
});

test("Given a comment's turn running, when a subagent's own subagent starts, then the call passes as it came", async () => {
  const engine = await started();
  await up(engine);
  await commentWhileIdle(
    engine,
    "http.fetch, the commands, a comment",
    "turn.start, a comment of spot's",
  );
  const nested = eventOf("agent.spawn, the main loop's", { parentAgentId: "a886c21a08b363afd" });
  const given: unknown[] = [];
  await engine.raise("agent.spawn", nested, (e) => given.push(e));
  expect(given).toEqual([nested]);
});

test("Given a comment's turn running, when a subagent is refused, then no thread waits for its report", async () => {
  const engine = await started();
  await up(engine);
  await commentWhileIdle(
    engine,
    "http.fetch, the commands, a comment",
    "turn.start, a comment of spot's",
  );
  await engine.raise("agent.spawn", eventOf("agent.spawn, the main loop's"), () =>
    resultOf("agent.spawn, no such agent"),
  );
  await engine.raise("turn.complete", eventOf("turn.complete, a comment of spot's"));
  await settle();
  expect([postedTo(engine, "/handoffs"), postedTo(engine, "/answers").length]).toEqual([[], 1]);
});

/** Has Claude Code busy with the change of the record, then the reply of the record come from the page. */
async function replyWhileBusy(engine: Engine, fork: CallName): Promise<void> {
  await commentWhileIdle(
    engine,
    "http.fetch, the commands, a change",
    "turn.start, a change of spot's",
  );
  engine.answer("model.fork", fork);
  await pull(engine, "http.fetch, the commands, a reply while busy");
}

const REPLY_TEXT = `A reply from spot on README.md, line 3 (${REPLY}):\n\nChange 41 to 42 on this line.\n\nThe thread that this reply follows reads so far, oldest first:\n\n<comment>\nWhy does this line say 41?\n</comment>\n\n<answer>\n${eventOf("turn.complete, a comment of spot's").answer}\n</answer>`;

test("Given Claude Code busy with a change, when a reply comes from the page, then it waits, and the fork's quick word goes to its thread", async () => {
  const engine = await started();
  await up(engine);
  await replyWhileBusy(engine, "model.fork, answered");
  expect([
    engine.argsOf("model.fork"),
    postedTo(engine, "/interims"),
    postedTo(engine, "/progress"),
    engine.argsOf("prompt.submit").length,
  ]).toEqual([
    [[{ prompt: interimAsk(REPLY_TEXT) }]],
    [{ id: REPLY, interim: resultOf("model.fork, answered").text }],
    [
      { id: CHANGE, progress: "running" },
      { id: REPLY, progress: "waiting" },
    ],
    1,
  ]);
});

test("Given a reply waiting behind a change, when the change's turn ends, then the reply goes to the session next, with HANDOFF beside it", async () => {
  const engine = await started();
  await up(engine);
  await replyWhileBusy(engine, "model.fork, answered");
  engine.answer("prompt.submit", "prompt.submit, taken");
  await engine.raise("turn.complete", eventOf("turn.complete, a change of spot's"));
  await settle();
  const passed: unknown[] = [];
  await engine.raise(
    "prompt.submit",
    eventOf("prompt.submit, a comment of spot's", { text: REPLY_TEXT }),
    (e) => passed.push(e),
  );
  expect([
    engine.argsOf("prompt.submit").at(-1),
    postedTo(engine, "/answers"),
    (passed[0] as { context: unknown }).context,
  ]).toEqual([
    [{ text: REPLY_TEXT }],
    [{ id: CHANGE, answer: eventOf("turn.complete, a change of spot's").answer }],
    [HANDOFF],
  ]);
});

test("Given Claude Code busy, when the fork has nothing to fork, then no quick word goes to the thread", async () => {
  const engine = await started();
  await up(engine);
  await replyWhileBusy(engine, "model.fork, nothing to fork");
  expect(postedTo(engine, "/interims")).toEqual([]);
});

test("Given Claude Code busy, when the fork is refused, then the user is told why and no quick word goes to the thread", async () => {
  const engine = await started();
  await up(engine);
  await replyWhileBusy(engine, "model.fork, refused");
  expect([toasts(engine), postedTo(engine, "/interims")]).toEqual([
    [
      "spot: Claude Code's quick word while it's busy failed: HooksError: spot: model.fork: takes { prompt, effort? } (a non-empty prompt) (host check)",
    ],
    [],
  ]);
});

test("Given a session stopped by an interrupt, when a comment comes, then the page hears that Claude Code didn't take it and why", async () => {
  const engine = await started();
  await up(engine);
  engine.answer("prompt.submit", "prompt.submit, dropped after an interrupt");
  await pull(engine, "http.fetch, the commands, a comment");
  expect(postedTo(engine, "/results")).toEqual([
    {
      id: QUESTION,
      result: {
        error:
          "spot: Claude Code didn't take the comment: the session was stopped and nobody has sent input since",
      },
    },
  ]);
});

test("Given the session refuses a submission, when a comment comes, then the page hears it failed and the next comment still goes", async () => {
  const engine = await started();
  await up(engine);
  engine.answer("prompt.submit", "prompt.submit, refused");
  await pull(engine, "http.fetch, the commands, a comment");
  expect(postedTo(engine, "/results")).toEqual([
    {
      id: QUESTION,
      result: {
        error:
          "spot: comment failed: HooksError: spot: $.prompt.submit takes { text } (a non-empty prompt)",
      },
    },
  ]);
});

test("Given the server can't take a post, when the mod tells where a comment stands, then the user is told what didn't reach the page", async () => {
  const engine = await started();
  await up(engine);
  engine.answer("http.fetch /progress", "http.fetch, a socket that isn't there");
  await commentWhileIdle(
    engine,
    "http.fetch, the commands, a comment",
    "turn.start, a comment of spot's",
  );
  expect(toasts(engine)).toEqual([
    "spot: where a comment stands didn't reach the page: HooksError: spot: $.http.fetch(http://spot/commands) over /nonexistent/spot.sock failed: ENOENT: ENOENT: Was there a typo in the url or port?",
  ]);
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
  engine.answer("store.get", "store.get, the server kept");
  engine.answer("store.delete", "store.delete");
  engine.answer("process.hookEnv", "process.hookEnv");
  engine.answer("process.spawn", "process.spawn, the server ready, then stopped by /stop");
  await engine.raise("classic.SessionStart", eventOf("classic.SessionStart, the session resumed"));
  await settle();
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
    "spot: the server didn't start again as the session resumed: what spot kept of its server for this session isn't a token, an address and a port. Run /spot:up to start it.",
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
