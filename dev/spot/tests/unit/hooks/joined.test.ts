// The real mod and the real server joined, so that a change of either that the other doesn't take
// shows. The double of Claude Code's engine carries the mod's processes and requests to the real
// server, and each case stands in for the page over HTTP.
import { afterEach, expect, test } from "bun:test";
import { rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as v from "valibot";
import { committedRepository, git, newRepository, newFolder, OWN_GIT } from "../folders";
import { aString } from "../matchers";
import { envOf, PLUGIN } from "../processes";
import { ghAnswering } from "../server/gh";
import { eventOf, nextOf, settle, type Engine } from "./engine";
import { COMMENT, COMMENT_PROMPT, NEXT, started, toldMainLoop, WORKER } from "./mod";
import translated from "./recorded/claude-code-2.1.358.json";

// The engine gives each worker an id of its own, where its record holds one.
const OTHER_WORKER = "b7e40f95a1c3d2680";

const servers: Array<{ kill: (signal: "SIGKILL") => void; exited: Promise<number> }> = [];
afterEach(async () => {
  for (const server of servers.splice(0)) {
    server.kill("SIGKILL");
    await server.exited;
  }
});

type Spawn = { argv: string[]; env: Record<string, string> };

async function* serverProcess(top: string, { argv, env }: Spawn) {
  const server = Bun.spawn(argv, {
    cwd: top,
    env: envOf({ ...OWN_GIT, ...env }),
    stdout: "pipe",
    stderr: "pipe",
  });
  servers.push(server);
  const stderr = new Response(server.stderr).text();
  const decoder = new TextDecoder();
  for await (const chunk of server.stdout) {
    yield { stream: "stdout", text: decoder.decode(chunk, { stream: true }) };
  }
  yield { stream: "stderr", text: await stderr };
}

const Thread = v.looseObject({
  id: v.string(),
  exchanges: v.array(
    v.looseObject({
      permissions: v.optional(v.array(v.looseObject({ request: v.string() }))),
    }),
  ),
});
const Ready = v.object({ threads: v.array(Thread), session: v.unknown() });

async function joined(serverEnv: Record<string, string> = {}, top: string = newRepository()) {
  const data = newFolder();
  // The machine's own `gh` writes into the case's folder, at times after the case has removed it.
  const { PATH } = ghAnswering("a branch with no pull request");
  const engine = await started();
  const unanswered = new Set<Promise<unknown>>();
  let page = new URL("http://127.0.0.1");

  Object.assign(engine.$.plugin, { root: PLUGIN });
  Object.assign(engine.$.process, {
    hookEnv: async () => ({ CLAUDE_PLUGIN_DATA: data, CLAUDE_CODE_SESSION_ID: "5066d301" }),
    spawn: ({ argv, env }: Spawn) =>
      serverProcess(top, { argv, env: { ...env, PATH, ...serverEnv } }),
  });
  Object.assign(engine.$.http, {
    fetch: (url: string, init: { method?: string; body?: string; socketPath?: string } = {}) => {
      const answered = (async () => {
        const { socketPath, method, body } = init;
        const response = await fetch(url, { method, body, unix: socketPath });
        return { ok: response.ok, status: response.status, text: await response.text() };
      })();
      // A permission request's answer waits on the user, so no case waits for it by itself.
      if (new URL(url).pathname !== "/permissions") {
        unanswered.add(answered);
        void answered.finally(() => unanswered.delete(answered)).catch(() => undefined);
      }
      return answered;
    },
  });

  // Settling alone ends no request to a real server.
  async function quiet(): Promise<void> {
    do {
      await Promise.allSettled(unanswered);
      await settle();
    } while (unanswered.size > 0);
  }

  async function up(): Promise<void> {
    engine.answer("env.get SANDBOX_NAME", "env.get SANDBOX_NAME, unset");
    const given = await engine.raise("tool.run mcp__spot__start", eventOf("tool.run, start"));
    const { result } = v.parse(v.object({ result: v.string() }), given);
    page = new URL(/Open (\S+)$/.exec(result)?.[1] ?? "");
    await quiet();
  }

  function ask(path: string, method: string, body?: unknown, signal?: AbortSignal) {
    return fetch(`${page.origin}${path}`, {
      method,
      signal,
      body: body === undefined ? undefined : JSON.stringify(body),
      headers: {
        Origin: page.origin,
        "X-Spot-Token": new URLSearchParams(page.hash.slice(1)).get("token") ?? "",
      },
    });
  }

  async function send(path: string, method: string, body?: unknown): Promise<void> {
    const response = await ask(path, method, body);
    if (!response.ok) throw new Error(`${path}: ${response.status} ${await response.text()}`);
  }

  // What a page that opens now is given.
  async function ready() {
    const leave = new AbortController();
    const response = await ask("/api/events", "GET", undefined, leave.signal);
    const decoder = new TextDecoder();
    let text = "";
    for await (const chunk of response.body ?? []) {
      text += decoder.decode(chunk, { stream: true });
      if (text.includes("\n\n")) break;
    }
    leave.abort();
    return v.parse(Ready, JSON.parse(/^data: (.*)$/m.exec(text)?.[1] ?? ""));
  }

  const threads = async () => (await ready()).threads;
  const session = async () => (await ready()).session;

  async function pullNow(): Promise<void> {
    engine.tick();
    await quiet();
  }

  async function give(command: string, id: string, params: Record<string, unknown>) {
    await send("/api/commands", "POST", { id, command, params });
    await pullNow();
  }

  async function pickModel(model: string): Promise<void> {
    await send("/api/preferences", "PATCH", { model });
  }

  // What the page's stream brings of `events` while `act` runs, up to the first result.
  async function hears(events: string[], act: () => Promise<void>) {
    const signal = AbortSignal.timeout(3000);
    const response = await ask("/api/events", "GET", undefined, signal);
    const decoder = new TextDecoder();
    const heard: Array<[string, unknown]> = [];
    let text = "";
    let acted: Promise<void> | undefined;
    for await (const chunk of response.body ?? []) {
      text += decoder.decode(chunk, { stream: true });
      const blocks = text.split("\n\n");
      text = blocks.pop() ?? "";
      for (const block of blocks) {
        const [, event = "", data = ""] = /^event: (.*)\ndata: (.*)$/.exec(block) ?? [];
        if (event === "ready") acted = act();
        if (events.includes(event)) heard.push([event, JSON.parse(data)]);
      }
      if (heard.some(([event]) => event === "result")) break;
    }
    await acted;
    return heard;
  }

  // A file where the folder of the work was, as a folder's mode doesn't stop a test run as root.
  function makeUnkept(): void {
    rmSync(join(top, ".spot"), { recursive: true });
    writeFileSync(join(top, ".spot"), "");
  }

  await up();
  return { session, makeUnkept, engine, up, quiet, send, threads, pullNow, give, pickModel, hears };
}

type Joined = Awaited<ReturnType<typeof joined>>;

const ON_README = { path: "README.md", start: 3, end: 3, comment: "Why does this line say 41?" };
const ON_README_TOO = { path: "README.md", start: 5, end: 5, comment: "And this one?" };
const ON_CALC = { path: "calc.py", start: 1, end: 1, comment: "What does this add?" };

function startsWorker(engine: Engine, agentId: string = WORKER): void {
  engine.answerWith("agent.spawn", "agent.spawn, a worker started", { agentId });
}

async function commented(spot: Joined, id: string, params: Record<string, unknown>) {
  startsWorker(spot.engine);
  await spot.give("comment", id, params);
}

async function writes(spot: Joined, agentId: string, text: string): Promise<unknown> {
  const answered = await spot.engine.raise(
    "tool.call mcp__spot__thread",
    eventOf("tool.run, thread of a worker", { agentId, text }),
  );
  await spot.quiet();
  return answered;
}

async function reports(spot: Joined, more: Record<string, unknown> = {}): Promise<void> {
  await spot.engine.raise("agent.report", eventOf("agent.report, a worker", more));
  spot.engine.elapse();
  await spot.quiet();
}

const STOPPED = { status: "stopped", text: "" };

function pendingCall(spot: Joined) {
  let settleCall: (result: unknown) => void = () => undefined;
  const settled = new Promise<unknown>((resolve) => (settleCall = resolve));
  const running = spot.engine.raise(
    "tool.call",
    eventOf("tool.call, Edit of a subagent", { agentId: WORKER }),
    () => settled,
  );
  return async () => {
    settleCall(nextOf("tool.call, Edit allowed"));
    await running;
  };
}

async function asksToEdit(spot: Joined) {
  const goOn = pendingCall(spot);
  const decided = spot.engine.raise(
    "classic.PermissionRequest",
    eventOf("classic.PermissionRequest, Edit of a subagent", { agent_id: WORKER }),
    () => nextOf("classic.PermissionRequest"),
  );
  let request: string | undefined;
  while (request === undefined) {
    const [thread] = await spot.threads();
    request = thread?.exchanges[0]?.permissions?.[0]?.request;
    await Bun.sleep(10);
  }
  return { decided, request, goOn };
}

const lineOf = ({ path, start, end }: typeof ON_README) => ({ path, lines: { start, end } });

test("Given the server started by /spot:up, when the page sends a comment and its worker writes a message and reports, then the worker starts by the model that the user picked on the page, the thread goes through Doing with the message to Done, and the main loop was told the comment, the message, and the note", async () => {
  const spot = await joined();
  await spot.pickModel("sonnet");
  await commented(spot, COMMENT, ON_README);
  const atStart = await spot.threads();
  await writes(spot, WORKER, "Got it: Say hello.");
  const atMessage = await spot.threads();
  await reports(spot);
  const atEnd = await spot.threads();

  const thread = (exchange: Record<string, unknown>) => [
    {
      id: COMMENT,
      ...lineOf(ON_README),
      exchanges: [{ id: COMMENT, comment: ON_README.comment, ...exchange }],
    },
  ];
  const messages = [{ id: aString, text: "Got it: Say hello." }];
  expect<unknown>([
    spot.engine.argsOf("agent.spawn"),
    atStart,
    atMessage,
    atEnd,
    toldMainLoop(spot.engine),
  ]).toEqual([
    [
      [
        {
          subagentType: "spot:worker",
          prompt: COMMENT_PROMPT,
          description: "spot's comment on README.md",
          model: "sonnet",
        },
      ],
    ],
    thread({ state: "doing" }),
    thread({ state: "doing", messages }),
    thread({ state: "done", messages }),
    [
      COMMENT_PROMPT,
      "spot's worker wrote in the thread on README.md, line 3:\n\nGot it: Say hello.",
      "Got it: Say hello.\n\nAsked: Say hello.",
    ],
  ]);
});

test("Given a thread whose work is done and a comment made since in another, when the page sends a reply in the first, then the same worker gets the reply with what was said in the other thread, once", async () => {
  const spot = await joined();
  await commented(spot, COMMENT, ON_README);
  await reports(spot);
  startsWorker(spot.engine, OTHER_WORKER);
  await spot.give("comment", NEXT, ON_CALC);
  await writes(spot, OTHER_WORKER, "It adds two numbers.");
  spot.engine.answer("session.send", "session.send, delivered to a worker that ended");
  await spot.give("reply", crypto.randomUUID(), { thread: COMMENT, comment: "And line 4?" });
  expect(spot.engine.argsOf("session.send")).toEqual([
    [
      {
        to: { agentId: WORKER },
        text: "What was said in spot's page's other threads since you last heard from the page:\n\n<review>\n<thread>\nOn calc.py, line 1.\n\n<user>\nWhat does this add?\n</user>\n\n<worker>\nIt adds two numbers.\n</worker>\n</thread>\n</review>\n\nThe user's reply in the thread:\n\nAnd line 4?",
      },
    ],
  ]);
});

test("Given a work under way and one that waits on the same file, when the page stops the first, then the first shows stopped and the second starts", async () => {
  const spot = await joined();
  await commented(spot, COMMENT, ON_README);
  await spot.give("comment", NEXT, ON_README_TOO);
  spot.engine.answer("agent.call", "agent.call, TaskStop of a background subagent");
  await spot.send(`/api/threads/${COMMENT}/stop`, "POST");
  await spot.pullNow();
  startsWorker(spot.engine, OTHER_WORKER);
  await reports(spot, STOPPED);
  expect<unknown>([await spot.threads(), spot.engine.argsOf("agent.call")]).toEqual([
    [
      {
        id: COMMENT,
        ...lineOf(ON_README),
        exchanges: [{ id: COMMENT, comment: ON_README.comment, state: "done", stopped: true }],
      },
      {
        id: NEXT,
        ...lineOf(ON_README_TOO),
        exchanges: [{ id: NEXT, comment: ON_README_TOO.comment, state: "doing" }],
      },
    ],
    [[{ tool: "TaskStop", input: { task_id: WORKER } }]],
  ]);
});

test("Given a work under way with a permission card open and a comment that waits on the same file, when the page resolves the first one's thread and its worker writes once more and ends as stopped, then the permission hook gives what the hooks beneath gave, the tool answers that the message is in the thread, the terminal says nothing, and the second starts", async () => {
  const spot = await joined();
  await commented(spot, COMMENT, ON_README);
  await spot.give("comment", NEXT, ON_README_TOO);
  const { decided, goOn } = await asksToEdit(spot);
  spot.engine.answer("agent.call", "agent.call, TaskStop of a background subagent");
  await spot.send(`/api/threads/${COMMENT}`, "DELETE");
  const gave = await decided;
  await goOn();
  await spot.pullNow();
  const answered = await writes(spot, WORKER, "One more thing.");
  startsWorker(spot.engine, OTHER_WORKER);
  await reports(spot, STOPPED);
  expect<unknown>([
    gave,
    answered,
    spot.engine.argsOf("ui.toast"),
    spot.engine.argsOf("agent.call"),
    await spot.threads(),
  ]).toEqual([
    nextOf("classic.PermissionRequest"),
    { result: "It's in the thread." },
    [],
    [[{ tool: "TaskStop", input: { task_id: WORKER } }]],
    [
      {
        id: NEXT,
        ...lineOf(ON_README_TOO),
        exchanges: [{ id: NEXT, comment: ON_README_TOO.comment, state: "doing" }],
      },
    ],
  ]);
});

test("Given a worker that asks to edit, when the page allows it, then the permission hook gives Claude Code allow and the card ends", async () => {
  const spot = await joined();
  await commented(spot, COMMENT, ON_README);
  const { decided, request, goOn } = await asksToEdit(spot);
  await spot.send("/api/permissions", "POST", { id: COMMENT, request, decision: "allow" });
  const gave = await decided;
  await goOn();
  const [thread] = await spot.threads();
  const { tool_name, tool_input } = eventOf("classic.PermissionRequest, Edit of a subagent");
  expect<unknown>([gave, thread?.exchanges[0]?.permissions]).toEqual([
    { decision: { behavior: "allow" } },
    [{ request, tool: tool_name, input: tool_input, after: 0, ended: true, decision: "allow" }],
  ]);
});

test("Given two works under way as /spot:dn stops the server, when one's worker writes and ends and /spot:up runs, then its thread shows the message and Done, and the other's still shows Doing", async () => {
  const spot = await joined();
  await commented(spot, COMMENT, ON_README);
  startsWorker(spot.engine, OTHER_WORKER);
  await spot.give("comment", NEXT, ON_CALC);
  await spot.engine.raise("tool.run mcp__spot__stop", eventOf("tool.run, stop"));
  const afterStop = await spot.threads().then(
    () => "the server answers",
    () => "no server answers",
  );
  await writes(spot, WORKER, "Got it: Say hello.");
  await reports(spot);
  await spot.up();
  expect<unknown>([afterStop, await spot.threads()]).toEqual([
    "no server answers",
    [
      {
        id: COMMENT,
        ...lineOf(ON_README),
        exchanges: [
          {
            id: COMMENT,
            comment: ON_README.comment,
            state: "done",
            messages: [{ id: aString, text: "Got it: Say hello." }],
          },
        ],
      },
      {
        id: NEXT,
        ...lineOf(ON_CALC),
        exchanges: [{ id: NEXT, comment: ON_CALC.comment, state: "doing" }],
      },
    ],
  ]);
});

test("Given a worker that asks to edit, when the terminal's dialog answers first and the mod next pulls, then the card ends with no decision", async () => {
  const spot = await joined();
  await commented(spot, COMMENT, ON_README);
  const { decided, request, goOn } = await asksToEdit(spot);
  await goOn();
  const gave = await decided;
  await spot.pullNow();
  const [thread] = await spot.threads();
  const { tool_name, tool_input } = eventOf("classic.PermissionRequest, Edit of a subagent");
  expect<unknown>([gave, thread?.exchanges[0]?.permissions]).toEqual([
    nextOf("classic.PermissionRequest"),
    [{ request, tool: tool_name, input: tool_input, after: 0, ended: true }],
  ]);
});

test("Given a passage of a file, when the page asks for its translation, then each part of the reply reaches the page, then how it ended", async () => {
  const spot = await joined();
  const id = crypto.randomUUID();
  const { asked } = translated.calls["model.stream, a passage of a Markdown file, by Sonnet"];
  spot.engine.answer("model.stream", "model.stream, a passage of a Markdown file, by Sonnet");
  const heard = await spot.hears(["part", "result"], () => spot.give("passage", id, asked));
  expect(heard).toEqual([
    ["part", { id, part: [{ id: 0, text: "メモ" }] }],
    ["part", { id, part: [{ id: 1, text: "メモは 1 件ずつすべて保持されます。" }] }],
    ["result", { id, result: {} }],
  ]);
});

test("Given a comment that the mod can't add to the conversation, when the page sends it, then the page hears why, its thread leaves the page, and no worker starts", async () => {
  const spot = await joined();
  // No record holds a refusal of session.append, so this is the engine's of another call.
  spot.engine.answer("session.append", "command.run, refused after an interrupt");
  const heard = await spot.hears(["resolved", "result"], () =>
    spot.give("comment", COMMENT, ON_README),
  );
  expect<unknown>([heard, await spot.threads(), spot.engine.argsOf("agent.spawn")]).toEqual([
    [
      ["resolved", { id: COMMENT }],
      [
        "result",
        { id: COMMENT, result: { error: expect.stringMatching(/^spot: comment failed: /) } },
      ],
    ],
    [],
    [],
  ]);
});

test("Given .spot/ unwritable, when a worker writes a message, then the tool tells the worker that it isn't in the thread, and the page shows none", async () => {
  const spot = await joined();
  await commented(spot, COMMENT, ON_README);
  spot.makeUnkept();
  const told = await writes(spot, WORKER, "Got it: Say hello.");
  const [thread] = await spot.threads();
  expect<unknown>([told, thread?.exchanges[0]?.messages]).toEqual([
    {
      deny: expect.stringMatching(
        /^spot: your message isn't in the thread: the change can't be kept: .*\. Post it again\.$/,
      ),
    },
    undefined,
  ]);
});

test("Given .spot/ unwritable, when the worker reports, then the terminal says how the work stands", async () => {
  const spot = await joined();
  await commented(spot, COMMENT, ON_README);
  spot.makeUnkept();
  await reports(spot);
  expect(spot.engine.argsOf("ui.toast").map(([text]) => text)).toEqual([
    expect.stringMatching(
      /^spot: the work on README\.md, line 3 is done, but the page doesn't show it: the change can't be kept: /,
    ),
  ]);
});

test("Given a branch with a pull request, when a turn ends and then a work, then gh runs once after each, and the page is told the branch and the pull request", async () => {
  const top = committedRepository({});
  git(top, "checkout", "-q", "-b", "feature");
  const gh = ghAnswering("an open pull request");
  const spot = await joined({ PATH: gh.PATH }, top);
  const ran = async (count: number) => {
    while (gh.runs() < count) await Bun.sleep(5);
    return gh.runs();
  };
  const atStart = await ran(1);
  await spot.engine.raise("turn.start", eventOf("turn.start, the user's prompt"));
  await spot.engine.raise("turn.complete", eventOf("turn.complete, the user's prompt"));
  await spot.quiet();
  const afterTurn = await ran(2);
  await commented(spot, COMMENT, ON_README);
  await reports(spot);
  const afterWork = await ran(3);
  await Bun.sleep(50);
  expect<unknown>([atStart, afterTurn, afterWork, gh.runs(), await spot.session()]).toEqual([
    1,
    2,
    3,
    3,
    expect.objectContaining({
      branch: "feature",
      pullRequest: {
        number: 329,
        url: "https://github.com/lovaizu/ccpm/pull/329",
        state: "open",
      },
    }),
  ]);
});
