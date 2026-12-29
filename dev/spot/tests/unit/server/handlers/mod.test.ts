import { beforeEach, expect, test } from "bun:test";
import type { ServerEvents } from "../../../../../../plugins/spot/contract/events";
import type { SessionStatus } from "../../../../../../plugins/spot/contract/session";
import { Threads } from "../../../../../../plugins/spot/server/domain/threads";
import { type ModDomain, modHandler } from "../../../../../../plugins/spot/server/handlers/mod";

const COLOR = {
  question: "Which color do you prefer?",
  header: "Color",
  options: [{ label: "Red", description: "A warm, bold color." }],
  multiSelect: false,
  recommended: "Red",
};
const BASH = { request: "p1", tool: "Bash", input: { command: "touch made.txt" } };

let calls: unknown[][];
let told: unknown[][];
let isFull: boolean;
beforeEach(() => {
  calls = [];
  told = [];
  isFull = false;
});

function reviewWithComment() {
  const threads = new Threads({
    work: { threads: [], view: { seen: [] } },
    working: [],
    keep: () => {
      if (isFull) throw new Error("ENOSPC");
    },
    tell: () => {},
  });
  threads.take({ id: "c1", command: "comment", params: { comment: "Why?" } });
  return threads;
}

function modWith(threads = reviewWithComment(), more: Partial<ModDomain> = {}) {
  let decide: (decision: "allow" | undefined) => void = () => {};
  const domain: ModDomain = {
    threads,
    commands: { take: () => [{ id: "c1", command: "clear", params: {} }] },
    session: {
      tellStatus: async (status: SessionStatus) => void calls.push(["tellStatus", status]),
      readHeader: async () => void calls.push(["readHeader"]),
    },
    permissions: {
      decisionOn: (request) => {
        calls.push(["decisionOn", request]);
        return new Promise((resolve) => {
          decide = resolve;
        });
      },
      settle: (request) => void calls.push(["settle", request]),
    },
    settings: { preferences: () => ({ model: "opus" }) },
    ...more,
  };
  const timeouts: number[] = [];
  const answer = modHandler(domain, {
    stream: {
      tell: <E extends keyof ServerEvents>(event: E, data: ServerEvents[E]) =>
        void told.push([event, data]),
    },
    stop: () => void calls.push(["stop"]),
  });
  return {
    threads,
    timeouts,
    decide: (decision: "allow" | undefined) => decide(decision),
    ask: (path: string, init: RequestInit = {}) =>
      answer(new Request(`http://spot${path}`, init), {
        timeout: (_request, seconds) => timeouts.push(seconds),
      }),
    post: (path: string, value: unknown) =>
      answer(new Request(`http://spot${path}`, { method: "POST", body: JSON.stringify(value) }), {
        timeout: (_request, seconds) => timeouts.push(seconds),
      }),
  };
}

async function answerOf(response: Response) {
  return { status: response.status, text: await response.text() };
}

const NONE = { status: 204, text: "" };

test("Given commands held, when the mod pulls, then it gets them", async () => {
  const response = await modWith().ask("/commands");
  expect(await response.json()).toEqual([{ id: "c1", command: "clear", params: {} }]);
});

test("Given a thread, when the mod asks for the review, then it gets every thread", async () => {
  const response = await modWith().ask("/review");
  expect(await response.json()).toEqual([
    { id: "c1", exchanges: [{ id: "c1", comment: "Why?", state: "waiting" }] },
  ]);
});

test("Given the workers' model chosen on the page, when the mod asks for it, then it gets it by its alias", async () => {
  expect(await answerOf(await modWith().ask("/model"))).toEqual({
    status: 200,
    text: '{"model":"opus"}',
  });
});

test("Given no model chosen, when the mod asks for the workers' model, then it gets none", async () => {
  const mod = modWith(reviewWithComment(), { settings: { preferences: () => ({}) } });
  expect(await answerOf(await mod.ask("/model"))).toEqual({ status: 200, text: "{}" });
});

test("Given a comment, when the mod tells it doing, a message, a card, and done, then each gets 204, the thread holds them, and the header is read once it's done, which no answer to the mod waits on, as gh may take seconds", async () => {
  const mod = modWith();
  const answers = [
    await answerOf(await mod.post("/states", { id: "c1", state: "doing" })),
    await answerOf(await mod.post("/messages", { id: "c1", text: "Looking." })),
    await answerOf(await mod.post("/messages", { id: "c1", questions: [COLOR] })),
  ];
  const beforeDone = calls.length;
  answers.push(await answerOf(await mod.post("/states", { id: "c1", state: "done" })));
  expect([answers, beforeDone, calls, mod.threads.review()[0]?.exchanges[0]]).toMatchObject([
    [NONE, NONE, NONE, NONE],
    0,
    [["readHeader"]],
    { state: "done", messages: [{ text: "Looking." }, { questions: [COLOR] }] },
  ]);
});

test("Given a comment, when the mod tells that its work stopped, then the comment is done and stopped and the header is read", async () => {
  const mod = modWith();
  const response = await mod.post("/endings", { id: "c1", stopped: true });
  expect([await answerOf(response), calls, mod.threads.review()[0]?.exchanges[0]]).toEqual([
    NONE,
    [["readHeader"]],
    { id: "c1", comment: "Why?", state: "done", stopped: true },
  ]);
});

test("Given a passage, when the mod tells a part of its result and then the result, then the page is told each", async () => {
  const mod = modWith();
  await mod.post("/parts", { id: "c9", part: [{ id: 0, text: "メモ" }] });
  await mod.post("/results", { id: "c9", result: {} });
  expect(told).toEqual([
    ["part", { id: "c9", part: [{ id: 0, text: "メモ" }] }],
    ["result", { id: "c9", result: {} }],
  ]);
});

test("Given a comment, when the mod tells it was refused, then it leaves the review and the page is told the result", async () => {
  const mod = modWith();
  const response = await mod.post("/results", { id: "c1", result: { error: "no" } });
  expect([await answerOf(response), mod.threads.review(), told]).toEqual([
    NONE,
    [],
    [["result", { id: "c1", result: { error: "no" } }]],
  ]);
});

test("Given a comment whose taking back can't be kept, when its refused result comes, then the page is told the result and the mod gets 500", async () => {
  const mod = modWith();
  isFull = true;
  const response = await mod.post("/results", { id: "c1", result: { error: "no" } });
  expect([await answerOf(response), told]).toEqual([
    { status: 500, text: "spot: the change can't be kept: Error: ENOSPC" },
    [["result", { id: "c1", result: { error: "no" } }]],
  ]);
});

test("Given a comment, when its worker asks a permission and the user decides, then the wait has no time limit and is answered with the decision", async () => {
  const mod = modWith();
  const waited = mod.post("/permissions", { id: "c1", ...BASH });
  while (calls.length === 0) await Bun.sleep(1);
  mod.decide("allow");
  expect([await answerOf(await waited), mod.timeouts, calls]).toEqual([
    { status: 200, text: '{"decision":"allow"}' },
    [0],
    [["decisionOn", "p1"]],
  ]);
});

test("Given a permission request settled elsewhere, when its wait is answered, then it gives no decision", async () => {
  const mod = modWith();
  const waited = mod.post("/permissions", { id: "c1", ...BASH });
  while (calls.length === 0) await Bun.sleep(1);
  mod.decide(undefined);
  expect(await answerOf(await waited)).toEqual({ status: 200, text: "{}" });
});

test("Given an open card, when the mod tells the request settled elsewhere, then the card ends with no decision and the wait is settled", async () => {
  const mod = modWith();
  mod.threads.requestPermission("c1", BASH);
  const response = await mod.post("/permission-ends", { id: "c1", request: "p1" });
  expect([
    await answerOf(response),
    calls,
    mod.threads.review()[0]?.exchanges[0]?.permissions,
  ]).toEqual([NONE, [["settle", "p1"]], [{ ...BASH, after: 0, ended: true }]]);
});

function resolved() {
  const threads = reviewWithComment();
  threads.advance("c1", "doing");
  threads.requestPermission("c1", BASH);
  threads.resolve("c1");
  return modWith(threads);
}

test.each([
  ["/states", { id: "c1", state: "done" }],
  ["/messages", { id: "c1", text: "Done." }],
  ["/endings", { id: "c1", stopped: true }],
  ["/permission-ends", { id: "c1", request: "p1" }],
  ["/results", { id: "c1", result: { error: "no" } }],
])(
  "Given a thread resolved while its work ran, when the mod posts to %s, then it gets 204",
  async (path, value) => {
    expect(await answerOf(await resolved().post(path, value))).toEqual(NONE);
  },
);

test("Given a thread resolved while its work ran, when the mod's refused result comes, then the page is told the result", async () => {
  await resolved().post("/results", { id: "c1", result: { error: "no" } });
  expect(told).toEqual([["result", { id: "c1", result: { error: "no" } }]]);
});

test("Given a thread resolved while its work ran, when the mod asks a permission, then the wait is answered at once with no decision", async () => {
  const mod = resolved();
  const response = await mod.post("/permissions", { id: "c1", ...BASH });
  expect([await answerOf(response), calls, mod.timeouts]).toEqual([
    { status: 200, text: "{}" },
    [],
    [],
  ]);
});

test("Given the session, when the mod tells it, then the session is told its status", async () => {
  const response = await modWith().post("/session", { isBusy: true });
  expect([await answerOf(response), calls]).toEqual([NONE, [["tellStatus", { isBusy: true }]]]);
});

test("Given the mod's stop, when it posts it, then it gets 204 before the server stops", async () => {
  const mod = modWith();
  const response = await mod.post("/stop", {});
  const before = calls.length;
  await Bun.sleep(5);
  expect([await answerOf(response), before, calls]).toEqual([NONE, 0, [["stop"]]]);
});

test("Given a body that isn't JSON, when the mod posts it, then it is refused with 400, naming JSON", async () => {
  const response = await modWith().ask("/states", { method: "POST", body: "{" });
  expect(await answerOf(response)).toEqual({ status: 400, text: "spot: a state must be JSON" });
});

test.each([
  ["POST", "/other"],
  ["GET", "/session"],
  ["DELETE", "/commands"],
])(
  "Given a request that the mod's side doesn't take, when it sends %s %s, then it is refused with 404",
  async (method, path) => {
    expect(await answerOf(await modWith().ask(path, { method }))).toEqual({
      status: 404,
      text: "spot: no such request",
    });
  },
);
