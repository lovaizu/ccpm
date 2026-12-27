import { expect, test } from "bun:test";
import {
  isPublished,
  Refused,
  serverClient,
  Unreached,
} from "../../../../../../plugins/spot/hooks/infra/serverClient";
import { WrongMessage } from "../../../../../../plugins/spot/contract/message";
import { rejected } from "../../thrown";
import { engineFor, type CallName, type Engine } from "../engine";

const SOCKET = "/home/user/.claude/plugins/data/spot-inline/0bce34a5.sock";
const TOKEN = "PM0mWATtMWrk8ORqrghs0A";
const URL = `http://127.0.0.1:7612/#token=${TOKEN}`;
const STATE = { to: "/states", id: "c1", state: "done" } as const;

/** The server's answer to `path`: the record of an answer, with what the case gives of it. */
function answering(path: string, more: Record<string, unknown>): Engine {
  const engine = engineFor(() => {});
  engine.answerWith(`http.fetch ${path}`, "http.fetch, a post to the server", more);
  return engine;
}

function refusing(path: string, status: number, text: string): Engine {
  return answering(path, { ok: false, status, text });
}

test("Given an answer of 204, when a state is told, then it is posted over the socket and nothing is thrown", async () => {
  const engine = engineFor(() => {});
  engine.answer("http.fetch /states", "http.fetch, a post to the server");
  await serverClient(engine.$, SOCKET).tell(STATE);
  expect(engine.argsOf("http.fetch")).toEqual([
    [
      "http://spot/states",
      { method: "POST", body: '{"id":"c1","state":"done"}', socketPath: SOCKET },
    ],
  ]);
});

test.each([
  [400, "spot: a state's \"id\" must be a command's id"],
  [500, "spot: the record can't be written"],
])(
  "Given an answer of %i, when a state is told, then it is refused with the server's words",
  async (status, text) => {
    const engine = refusing("/states", status, text);
    expect(await rejected(serverClient(engine.$, SOCKET).tell(STATE))).toEqual({
      type: Refused,
      message: text.slice("spot: ".length),
    });
  },
);

test("Given no answer, when a state is told, then it is unreached, with the engine's words", async () => {
  const engine = engineFor(() => {});
  engine.answer("http.fetch /states", "http.fetch, a socket that isn't there");
  expect(await rejected(serverClient(engine.$, SOCKET).tell(STATE))).toEqual({
    type: Unreached,
    message: expect.stringMatching(/^HooksError: spot: \$\.http\.fetch/),
  });
});

test.each([
  [
    { to: "/messages", id: "c1", said: { text: "Hi." } },
    { id: "c1", text: "Hi." },
  ],
  [
    { to: "/endings", id: "c1", ending: { stopped: true } },
    { id: "c1", stopped: true },
  ],
  [{ to: "/session", status: { isBusy: true } }, { isBusy: true }],
] as const)(
  "Given %j to tell, when it is told, then the body is what the server reads there",
  async (told, body) => {
    const engine = engineFor(() => {});
    engine.answer(`http.fetch ${told.to}`, "http.fetch, a post to the server");
    await serverClient(engine.$, SOCKET).tell(told);
    expect(engine.argsOf("http.fetch")[0]?.[1]).toEqual({
      method: "POST",
      body: JSON.stringify(body),
      socketPath: SOCKET,
    });
  },
);

test.each([
  ["<html>", "the server's review must be JSON"],
  ['{"threads":[]}', 'threads must be a list of threads, not {"threads":[]}'],
])(
  "Given a review that reads %s, when the review is read, then it is refused as a wrong shape",
  async (text, message) => {
    const engine = answering("/review", { text });
    expect(await rejected(serverClient(engine.$, SOCKET).review())).toEqual({
      type: WrongMessage,
      message,
    });
  },
);

test.each([
  ['{"model":"opus"}', "opus"],
  ["{}", undefined],
])(
  "Given the workers' model answered as %s, when it is read, then it is %s",
  async (text, model) => {
    const engine = answering("/model", { text });
    expect(await serverClient(engine.$, SOCKET).model()).toBe(model);
  },
);

test("Given a request refused, when the permission is asked, then it is refused with the server's words", async () => {
  const engine = refusing("/permissions", 500, "spot: the record can't be written");
  const asked = serverClient(engine.$, SOCKET).ask({
    id: "c1",
    request: "r1",
    tool: "Edit",
    input: {},
  });
  expect(await rejected(asked)).toEqual({ type: Refused, message: "the record can't be written" });
});

async function published(probe: CallName, url = URL): Promise<unknown[]> {
  const engine = engineFor(() => {});
  engine.answer("http.fetch /spot-probe", probe);
  return [await isPublished(engine.$, url), engine.calls];
}

const PROBED = [{ call: "http.fetch", args: ["http://host.docker.internal:7612/spot-probe"] }];

test("Given no port published, when the mod asks the host's port, then the sandbox's proxy answers 502 and it isn't published", async () => {
  expect(await published("http.fetch, the probe of a port not published")).toEqual([false, PROBED]);
});

test("Given the request to the host's port fails, when the mod asks it, then it isn't published", async () => {
  expect(await published("http.fetch, a socket that isn't there")).toEqual([false, PROBED]);
});

test("Given the host's port published to this session's server, when the mod asks it, then the answer is the token's proof and it is published", async () => {
  expect(
    await published("http.fetch, the probe of a port that reaches the server of the token"),
  ).toEqual([true, PROBED]);
});

test("Given the host's port reaching another server, when the mod asks it, then its answer isn't the proof and it isn't published", async () => {
  expect(await published("http.fetch, the probe of a port that reaches another server")).toEqual([
    false,
    PROBED,
  ]);
});

test("Given a URL with no token, when the mod asks the host's port that reaches the server, then the proof isn't that of no token and it isn't published", async () => {
  const [isIt] = await published(
    "http.fetch, the probe of a port that reaches the server of the token",
    "http://127.0.0.1:7612/",
  );
  expect(isIt).toBe(false);
});
