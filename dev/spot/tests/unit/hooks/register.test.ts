import { expect, test } from "bun:test";
import * as v from "valibot";
import { register } from "../../../../../plugins/spot/hooks/register";
import { SAID_SCHEMA } from "../../../../../plugins/spot/contract/thread";
import { THREAD_DESCRIPTION } from "../../../../../plugins/spot/hooks/domain/prompts";
import { namesRequest, passageRequest } from "../../../../../plugins/spot/hooks/domain/translation";
import { engineFor, eventOf, settle } from "./engine";
import { postedTo, pull, started, up } from "./mod";

const SOCKET = "/home/user/.claude/plugins/data/spot-inline/0bce34a5.sock";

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
      [{ name: "thread", description: THREAD_DESCRIPTION, inputSchema: SAID_SCHEMA }],
    ],
    [eventOf("session.start")],
  ]);
});

test("Given no server running, when the user's turn starts and ends, then nothing is posted", async () => {
  const engine = await started();
  await engine.raise("turn.start", eventOf("turn.start, the user's prompt"));
  await engine.raise("turn.complete", eventOf("turn.complete, the user's prompt"));
  await settle();
  expect(engine.argsOf("http.fetch")).toEqual([]);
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

test("Given a passage to translate, when the picked model writes its reply, then each block reaches the page once the one before it did, before the reply ends, and the answer after them, through the session's own model client, which counts toward the session's cost", async () => {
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

test("Given the server running, when the user's turn starts, then the session is told busy with nothing of the context", async () => {
  const engine = await started();
  await up(engine);
  await engine.raise("turn.start", eventOf("turn.start, the user's prompt"));
  await settle();
  expect(postedTo(engine, "/session").at(-1)).toEqual({ isBusy: true });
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
