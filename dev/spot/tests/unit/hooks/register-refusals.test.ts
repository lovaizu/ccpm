import { expect, test } from "bun:test";
import { eventOf, nextOf, settle, type CallName, type Engine } from "./engine";
import {
  bodyOf,
  chooseModel,
  COMMENT,
  commentWorking,
  postedTo,
  pull,
  pullCommands,
  started,
  toldMainLoop,
  up,
  WORKER,
} from "./mod";

const NO_SOCKET = "http.fetch, a socket that isn't there";
const UNREACHED =
  "HooksError: spot: $.http.fetch(http://spot/commands) over /nonexistent/spot.sock failed: ENOENT: ENOENT: Was there a typo in the url or port?";
const EDIT = eventOf("tool.call, Edit of a subagent", { agentId: WORKER });
const ASKED = eventOf("classic.PermissionRequest, Edit of a subagent", { agent_id: WORKER });

function refuses(engine: Engine, path: string, words: string): void {
  engine.answerWith(`http.fetch ${path}`, "http.fetch, a post to the server", {
    ok: false,
    status: 500,
    text: `spot: ${words}`,
  });
}

function toasts(engine: Engine): unknown[] {
  return engine.argsOf("ui.toast").map(([text]) => text);
}

async function working(spawned?: CallName): Promise<Engine> {
  const engine = await started();
  await up(engine, spawned);
  await commentWorking(engine);
  return engine;
}

async function writes(engine: Engine): Promise<unknown> {
  return engine.raise("tool.call mcp__spot__thread", eventOf("tool.run, thread of a worker"));
}

async function reports(engine: Engine, more: Record<string, unknown> = {}): Promise<void> {
  await engine.raise("agent.report", eventOf("agent.report, a worker", more));
  await settle();
}

async function serverGone(engine: Engine): Promise<void> {
  engine.stopProcesses();
  await settle();
}

test("Given a server that refuses a worker's message, when the worker writes it, then the tool tells the worker to post it again and the main loop isn't told it", async () => {
  const engine = await working();
  const before = toldMainLoop(engine);
  refuses(engine, "/messages", "the record can't be written");
  expect([await writes(engine), toldMainLoop(engine), toasts(engine)]).toEqual([
    {
      deny: "spot: your message isn't in the thread: the record can't be written. Post it again.",
    },
    before,
    [],
  ]);
});

test("Given no answer to a worker's message, when the next server starts, then the tool answered as if none ran, the main loop was told, and the next server gets the message", async () => {
  const engine = await working("process.spawn, the server ready, then stopped from outside");
  engine.answer("http.fetch /messages", NO_SOCKET);
  const answered = await writes(engine);
  const told = toldMainLoop(engine).at(-1);
  await serverGone(engine);
  await up(engine);
  expect([answered, told, postedTo(engine, "/messages")]).toEqual([
    { result: "It's in the thread." },
    "spot's worker wrote in the thread on README.md, line 3:\n\nGot it: Say hello.",
    [
      { id: COMMENT, text: "Got it: Say hello." },
      { id: COMMENT, text: "Got it: Say hello." },
    ],
  ]);
});

test("Given a message kept while no server ran, when the next server refuses it, then the terminal says what the thread lacks, and why", async () => {
  const engine = await working("process.spawn, the server ready, then stopped from outside");
  await serverGone(engine);
  await writes(engine);
  refuses(engine, "/messages", "no such thread on the page");
  await up(engine);
  expect(toasts(engine).at(-1)).toBe(
    "spot: the thread on README.md, line 3 lacks a worker's message: no such thread on the page",
  );
});

test.each([
  [
    "doing",
    "/states",
    async () => {},
    "spot: the work on README.md, line 3 is under way, but the page doesn't show it: the record can't be written",
  ],
  [
    "done",
    "/states",
    (engine: Engine) => reports(engine),
    "spot: the work on README.md, line 3 is done, but the page doesn't show it: the record can't be written",
  ],
  [
    "failed",
    "/endings",
    (engine: Engine) => reports(engine, { status: "failed" }),
    "spot: the work on README.md, line 3 failed (spot: the worker that worked on it failed.), but the page doesn't show it: the record can't be written",
  ],
  [
    "stopped",
    "/endings",
    (engine: Engine) => reports(engine, { status: "stopped" }),
    "spot: the work on README.md, line 3 was stopped, but the page doesn't show it: the record can't be written",
  ],
])(
  "Given a server that refuses to hear that a work is %s, when it is told, then the terminal says which work, how it stands, and why the page doesn't show it",
  async (stands, path, act, toast) => {
    const engine = await started();
    await up(engine);
    if (stands === "doing") refuses(engine, path, "the record can't be written");
    await commentWorking(engine);
    if (stands !== "doing") refuses(engine, path, "the record can't be written");
    await act(engine);
    expect(toasts(engine)).toEqual([toast]);
  },
);

test("Given a comment on no file and a server that refuses its state, when it starts, then the terminal says the work is on no file", async () => {
  const engine = await started();
  await up(engine);
  chooseModel(engine);
  engine.answer("agent.spawn", "agent.spawn, a worker started");
  refuses(engine, "/states", "the record can't be written");
  await pullCommands(engine, [{ id: COMMENT, command: "comment", params: { comment: "Why?" } }]);
  expect(toasts(engine)).toEqual([
    "spot: the work on no file is under way, but the page doesn't show it: the record can't be written",
  ]);
});

test("Given no answer to how a work stands, when the next server starts, then the terminal says nothing and that server hears it", async () => {
  const engine = await started();
  await up(engine, "process.spawn, the server ready, then stopped from outside");
  engine.answer("http.fetch /states", NO_SOCKET);
  await commentWorking(engine);
  const said = toasts(engine);
  await serverGone(engine);
  await up(engine);
  expect([said, postedTo(engine, "/states")]).toEqual([
    [],
    [
      { id: COMMENT, state: "doing" },
      { id: COMMENT, state: "doing" },
    ],
  ]);
});

// The call stays pending, as it does while the terminal's dialog waits on its permission.
function pendingCall(engine: Engine): () => Promise<void> {
  let settleCall: (result: unknown) => void = () => undefined;
  const settled = new Promise<unknown>((resolve) => (settleCall = resolve));
  const running = engine.raise("tool.call", EDIT, () => settled);
  return async () => {
    settleCall(nextOf("tool.call, Edit allowed"));
    await running;
  };
}

function asks(engine: Engine): Promise<unknown> {
  return engine.raise("classic.PermissionRequest", ASKED, () =>
    nextOf("classic.PermissionRequest"),
  );
}

test("Given a server that refuses a permission request, when a worker asks it, then the terminal's dialog alone decides, the terminal says why no card shows, and no card is ended", async () => {
  const engine = await working();
  const goOn = pendingCall(engine);
  refuses(engine, "/permissions", "the record can't be written");
  const decided = await asks(engine);
  await goOn();
  await pull(engine, "http.fetch, the commands, none");
  expect([decided, toasts(engine), postedTo(engine, "/permission-ends")]).toEqual([
    nextOf("classic.PermissionRequest"),
    ["spot: no card shows the permission request on spot's page: the record can't be written"],
    [],
  ]);
});

test("Given no answer to a permission request, when a worker asks it, then the terminal's dialog alone decides and the terminal says nothing", async () => {
  const engine = await working();
  const goOn = pendingCall(engine);
  engine.answer("http.fetch /permissions", NO_SOCKET);
  const decided = await asks(engine);
  await goOn();
  expect([decided, toasts(engine)]).toEqual([nextOf("classic.PermissionRequest"), []]);
});

test("Given a permission request whose tool call has gone on, when the server then refuses it, then the hook gives what the hooks beneath gave and the terminal says nothing", async () => {
  const engine = await working();
  const answer = Promise.withResolvers<void>();
  engine.during("http.fetch /permissions", () => answer.promise);
  const goOn = pendingCall(engine);
  refuses(engine, "/permissions", "the record can't be written");
  const deciding = asks(engine);
  await settle();
  await goOn();
  const decided = await deciding;
  answer.resolve();
  await settle();
  expect([decided, toasts(engine)]).toEqual([nextOf("classic.PermissionRequest"), []]);
});

test("Given a permission request that waits as the server stops, when the wait then fails, then no end of its card goes to the next server", async () => {
  const engine = await working("process.spawn, the server ready, then stopped from outside");
  const goOn = pendingCall(engine);
  engine.during("http.fetch /permissions", () => serverGone(engine));
  engine.answer("http.fetch /permissions", NO_SOCKET);
  await asks(engine);
  await goOn();
  await up(engine);
  await pull(engine, "http.fetch, the commands, none");
  expect(postedTo(engine, "/permission-ends")).toEqual([]);
});

const OTHERS: Array<[string, string, (engine: Engine) => Promise<unknown>]> = [
  [
    "the state of the session",
    "/session",
    (engine) => engine.raise("turn.start", eventOf("turn.start, the user's prompt")),
  ],
  [
    "part of a translation",
    "/parts",
    (engine) => {
      engine.answer("model.stream", "model.stream, a passage of a Markdown file, by Sonnet");
      return pull(engine, "http.fetch, the commands, a passage");
    },
  ],
  [
    "the result of compact",
    "/results",
    (engine) => {
      engine.answer("command.run", "command.run, /compact");
      return pull(engine, "http.fetch, the commands, compact");
    },
  ],
  [
    "how a permission request ended",
    "/permission-ends",
    async (engine) => {
      await commentWorking(engine);
      const goOn = pendingCall(engine);
      engine.answer("http.fetch /permissions", "http.fetch, a permission settled in the terminal");
      await asks(engine);
      await goOn();
      await pull(engine, "http.fetch, the commands, none");
    },
  ],
];

test.each(OTHERS)(
  "Given a server that refuses %s, when it is told, then the terminal says what the page lacks, and why",
  async (what, path, act) => {
    const engine = await started();
    await up(engine);
    refuses(engine, path, "the record can't be written");
    await act(engine);
    await settle();
    expect(toasts(engine)[0]).toBe(
      `spot: ${what} didn't reach the page: the record can't be written`,
    );
  },
);

test.each(OTHERS)(
  "Given no answer to the telling of %s, when it is told, then the terminal says what the page lacks, and why",
  async (what, path, act) => {
    const engine = await started();
    await up(engine);
    engine.answer(`http.fetch ${path}`, NO_SOCKET);
    await act(engine);
    await settle();
    expect(toasts(engine)[0]).toBe(`spot: ${what} didn't reach the page: ${UNREACHED}`);
  },
);

test("Given a translation under way as the server stops, when a part and then the result come, then nothing is sent and the terminal says nothing", async () => {
  const engine = await started();
  await up(engine);
  engine.during("model.stream", () => {});
  const reached = Promise.withResolvers<void>();
  engine.during("http.fetch /parts", () => reached.promise);
  engine.answer("model.stream", "model.stream, a passage of a Markdown file, by Sonnet");
  await pull(engine, "http.fetch, the commands, a passage");
  engine.answer("http.fetch /stop", "http.fetch, a post to the server");
  engine.during("http.fetch /stop", () => engine.stopProcesses());
  await engine.raise("tool.run mcp__spot__stop", eventOf("tool.run, stop"));
  reached.resolve();
  await settle();
  expect([postedTo(engine, "/parts").length, postedTo(engine, "/results"), toasts(engine)]).toEqual(
    [1, [], []],
  );
});

test("Given a server that refuses to give its commands, when the mod pulls twice, then the terminal says why once", async () => {
  const engine = await started();
  await up(engine);
  refuses(engine, "/commands", "the record can't be read");
  refuses(engine, "/commands", "the record can't be read");
  engine.tick();
  await settle();
  engine.tick();
  await settle();
  expect(toasts(engine)).toEqual([
    "spot: the page's commands didn't reach the session: the record can't be read",
  ]);
});

test("Given commands refused, then given, then refused again, when the mod pulls, then the terminal says why each time that they stop coming", async () => {
  const engine = await started();
  await up(engine);
  refuses(engine, "/commands", "the record can't be read");
  engine.tick();
  await settle();
  await pull(engine, "http.fetch, the commands, none");
  refuses(engine, "/commands", "the record can't be read");
  engine.tick();
  await settle();
  expect(toasts(engine).length).toBe(2);
});

test("Given no answer to the ask for commands, when the mod pulls, then the terminal says nothing and the next pull asks again", async () => {
  const engine = await started();
  await up(engine);
  await pull(engine, NO_SOCKET);
  await pull(engine, "http.fetch, the commands, none");
  expect([
    toasts(engine),
    engine.argsOf("http.fetch").filter(([url]) => url === "http://spot/commands").length,
  ]).toEqual([[], 2]);
});

test("Given a command of a wrong shape, when the mod pulls it, then the terminal says why it didn't reach the session and no worker starts", async () => {
  const engine = await started();
  await up(engine);
  await pullCommands(engine, [
    { id: COMMENT, command: "comment", params: { path: "README.md", comment: " " } },
  ]);
  expect([toasts(engine), engine.argsOf("agent.spawn")]).toEqual([
    [
      'spot: the page\'s commands didn\'t reach the session: Error: a comment\'s "comment" must be the text that the user wrote, not " "',
    ],
    [],
  ]);
});

test("Given usage that can't be read, when the header's state is told, then the terminal says the context used can't show", async () => {
  const engine = await started();
  engine.answer("session.usage", "command.run, refused after an interrupt");
  await up(engine);
  expect(toasts(engine)).toEqual([
    `spot: the page's header can't show the context used: HooksError: spot: $.command.run: the session was stopped and nobody has sent input since`,
  ]);
});

test("Given no turn yet, when the server starts, then the session is told with no context used", async () => {
  const engine = await started();
  engine.answer("session.usage", "session.usage, before any turn");
  await up(engine);
  expect(postedTo(engine, "/session")).toEqual([{ isBusy: false, context: null }]);
});

const MESSAGE = ["http://spot/messages", { id: COMMENT, text: "Got it: Say hello." }];
const DOING = ["http://spot/states", { id: COMMENT, state: "doing" }];
const DONE = ["http://spot/states", { id: COMMENT, state: "done" }];

function threadPosts(engine: Engine): unknown[] {
  return engine.calls
    .filter(
      ({ call, args }) => call === "http.fetch" && /messages|states|endings/.test(String(args[0])),
    )
    .map(({ args }) => [args[0], bodyOf(args[1])]);
}

test("Given no answer to a worker's message while the server runs, when the worker reports, then the server gets the message again ahead of the state done", async () => {
  const engine = await working();
  engine.answer("http.fetch /messages", NO_SOCKET);
  await writes(engine);
  await reports(engine);
  expect(threadPosts(engine)).toEqual([DOING, MESSAGE, MESSAGE, DONE]);
});

test("Given a worker's message that the server still doesn't answer as the worker reports, when the server answers the next pull, then it gets the message and then the state done", async () => {
  const engine = await working();
  engine.answer("http.fetch /messages", NO_SOCKET, NO_SOCKET);
  await writes(engine);
  await reports(engine);
  const before = threadPosts(engine);
  await pull(engine, "http.fetch, the commands, none");
  expect([before, threadPosts(engine).slice(before.length)]).toEqual([
    [DOING, MESSAGE, MESSAGE],
    [MESSAGE, DONE],
  ]);
});

test("Given no answer to how a work ended while the server runs, when a pull gets no answer and the next one does, then only the answered one has the server get the ending again", async () => {
  const engine = await working();
  engine.answer("http.fetch /endings", NO_SOCKET);
  await reports(engine, { status: "stopped" });
  await pull(engine, NO_SOCKET);
  const unanswered = postedTo(engine, "/endings").length;
  await pull(engine, "http.fetch, the commands, none");
  expect([unanswered, postedTo(engine, "/endings")]).toEqual([
    1,
    [
      { id: COMMENT, stopped: true },
      { id: COMMENT, stopped: true },
    ],
  ]);
});
