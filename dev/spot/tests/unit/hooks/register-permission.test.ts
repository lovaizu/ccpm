import { expect, test } from "bun:test";
import { eventOf, nextOf, settle, type CallName, type Engine } from "./engine";
import { COMMENT, commentWorking, postedTo, pull, started, up, WORKER } from "./mod";

// The Edit of the comment's worker, and that of the main loop, which takes no part in the page.
const EDIT = eventOf("tool.call, Edit of a subagent", { agentId: WORKER });
const ASKED = eventOf("classic.PermissionRequest, Edit of a subagent", { agent_id: WORKER });
const MAIN_EDIT = eventOf("tool.call, Edit of the main loop");
const MAIN_ASKED = eventOf("classic.PermissionRequest, Edit of the main loop");
const DENIED = {
  decision: { behavior: "deny", message: "The user denied this on spot's page." },
};

// The call stays pending, as it does while the terminal's dialog waits on its permission.
function pendingCall(): { next: () => Promise<unknown>; settle: (result: unknown) => void } {
  let settleCall: (result: unknown) => void = () => undefined;
  const settled = new Promise<unknown>((resolve) => (settleCall = resolve));
  return { next: () => settled, settle: (result) => settleCall(result) };
}

async function ask(
  engine: Engine,
  call: unknown,
  asked: unknown,
  waited: CallName,
): Promise<unknown> {
  const pending = pendingCall();
  const running = engine.raise("tool.call", call, pending.next);
  engine.answer("http.fetch /permissions", waited);
  const decided = await engine.raise("classic.PermissionRequest", asked, () =>
    nextOf("classic.PermissionRequest"),
  );
  pending.settle(nextOf("tool.call, Edit allowed"));
  await running;
  return decided;
}

async function askedOutsideThePage(
  engine: Engine,
  call: unknown,
  asked: unknown,
): Promise<unknown[]> {
  const pending = pendingCall();
  const running = engine.raise("tool.call", call, pending.next);
  const decided = await engine.raise("classic.PermissionRequest", asked, () =>
    nextOf("classic.PermissionRequest"),
  );
  pending.settle(nextOf("tool.call, Edit allowed"));
  await running;
  return [decided, postedTo(engine, "/permissions")];
}

function requestsPosted(engine: Engine): unknown[] {
  return postedTo(engine, "/permissions").map((each) => ({
    ...(each as Record<string, unknown>),
    request: "<request>",
  }));
}

test("Given a comment's worker at work, when its Edit asks a permission and the page allows it, then the request goes to the server under the comment's id and the hook allows it", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  const decided = await ask(engine, EDIT, ASKED, "http.fetch, a permission allowed on the page");
  expect([decided, requestsPosted(engine)]).toEqual([
    { decision: { behavior: "allow" } },
    [{ id: COMMENT, request: "<request>", tool: "Edit", input: ASKED.tool_input }],
  ]);
});

test("Given a comment's worker at work, when the page denies its request, then the hook denies it, telling Claude Code that the user denied it on the page", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  expect(await ask(engine, EDIT, ASKED, "http.fetch, a permission denied on the page")).toEqual(
    DENIED,
  );
});

test("Given a worker's request open on the page, when the terminal's dialog settles it first, then the hook gives what the hooks beneath gave and the next pull ends the card", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  engine.during("http.fetch /permissions", () => new Promise<never>(() => {}));
  const pending = pendingCall();
  const running = engine.raise("tool.call", EDIT, pending.next);
  engine.always("http.fetch /permissions", "http.fetch, a permission allowed on the page");
  const deciding = engine.raise("classic.PermissionRequest", ASKED, () =>
    nextOf("classic.PermissionRequest"),
  );
  await settle();
  pending.settle(nextOf("tool.call, Edit allowed"));
  const [called, decided] = await Promise.all([running, deciding]);
  await pull(engine, "http.fetch, the commands, none");
  const [request] = postedTo(engine, "/permissions") as Array<{ request: string }>;
  expect([called, decided, postedTo(engine, "/permission-ends")]).toEqual([
    nextOf("tool.call, Edit allowed"),
    nextOf("classic.PermissionRequest"),
    [{ id: COMMENT, request: request?.request }],
  ]);
});

test("Given a worker's request, when the server's wait answers with no decision, as once the card ended, then the hook gives what the hooks beneath gave and the next pull ends the card", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  const decided = await ask(
    engine,
    EDIT,
    ASKED,
    "http.fetch, a permission settled in the terminal",
  );
  await pull(engine, "http.fetch, the commands, none");
  expect([decided, postedTo(engine, "/permission-ends").length]).toEqual([
    nextOf("classic.PermissionRequest"),
    1,
  ]);
});

test("Given a worker's request, when the wait for the page fails, as past the ten minutes that a fetch may wait, then the hook gives what the hooks beneath gave, so the terminal's dialog answers it, and the next pull ends the card", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  const decided = await ask(engine, EDIT, ASKED, "http.fetch, a socket that isn't there");
  await pull(engine, "http.fetch, the commands, none");
  expect([decided, postedTo(engine, "/permission-ends").length]).toEqual([
    nextOf("classic.PermissionRequest"),
    1,
  ]);
});

test("Given a comment's worker at work, when a hook beneath decides its request, then its decision stands and no card goes to the server", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  const pending = pendingCall();
  const running = engine.raise("tool.call", EDIT, pending.next);
  const decided = await engine.raise("classic.PermissionRequest", ASKED, () => DENIED);
  pending.settle(nextOf("tool.call, Edit denied on spot's page"));
  await running;
  expect([decided, postedTo(engine, "/permissions")]).toEqual([DENIED, []]);
});

test("Given a Read and an Edit of a worker under way side by side, when the Edit asks a permission, then the card is the Edit's", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  const read = pendingCall();
  const reading = engine.raise(
    "tool.call",
    { tool: "Read", file_path: "/work/demo/README.md", tool_use_id: "toolu_read" },
    read.next,
  );
  await ask(engine, EDIT, ASKED, "http.fetch, a permission allowed on the page");
  read.settle({});
  await reading;
  expect(requestsPosted(engine)).toEqual([
    { id: COMMENT, request: "<request>", tool: "Edit", input: ASKED.tool_input },
  ]);
});

test("Given a comment's worker at work, when the main loop's Edit asks a permission, then the hook gives what the hooks beneath gave and no card goes to the server", async () => {
  const engine = await started();
  await up(engine);
  await commentWorking(engine);
  expect(await askedOutsideThePage(engine, MAIN_EDIT, MAIN_ASKED)).toEqual([
    nextOf("classic.PermissionRequest"),
    [],
  ]);
});

test("Given no worker of the page in the session, when a subagent's Edit asks a permission, then the call and the request pass on as they came and no card goes to the server", async () => {
  const engine = await started();
  await up(engine);
  const given: unknown[] = [];
  const pending = pendingCall();
  const running = engine.raise("tool.call", EDIT, (e) => {
    given.push(e);
    return pending.next();
  });
  const decided = await engine.raise("classic.PermissionRequest", ASKED, (e) => {
    given.push(e);
    return nextOf("classic.PermissionRequest");
  });
  pending.settle(nextOf("tool.call, Edit allowed"));
  expect([await running, decided, given, postedTo(engine, "/permissions")]).toEqual([
    nextOf("tool.call, Edit allowed"),
    nextOf("classic.PermissionRequest"),
    [EDIT, ASKED],
    [],
  ]);
});

test("Given a comment's worker at work and the server stopped from outside, when its Edit asks a permission, then the hook gives what the hooks beneath gave and no card goes to the server", async () => {
  const engine = await started();
  await up(engine, "process.spawn, the server ready, then stopped from outside");
  await commentWorking(engine);
  engine.stopProcesses();
  await settle();
  expect(await askedOutsideThePage(engine, EDIT, ASKED)).toEqual([
    nextOf("classic.PermissionRequest"),
    [],
  ]);
});
