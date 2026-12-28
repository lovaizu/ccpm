import { expect, spyOn, test } from "bun:test";
import type { Session as Header } from "../../../../../../plugins/spot/contract/session";
import { Session } from "../../../../../../plugins/spot/server/domain/session";

type Read = Pick<Header, "branch" | "pullRequest">;

function sessionWith() {
  const told: Header[] = [];
  const asks: ((header: Read) => void)[] = [];
  const calls: string[] = [];
  const session = new Session({
    diffs: {
      header: () => {
        calls.push("header");
        return new Promise((resolve) => asks.push(resolve));
      },
      forgetPullRequest: () => {
        calls.push("forget");
      },
    },
    tell: (header) => told.push(header),
  });
  return { session, told, asks, calls };
}

test("Given a session as it starts, when it's shown, then it is idle with no branch", () => {
  expect(sessionWith().session.shown()).toEqual({ isBusy: false });
});

test("Given a header read, when the mod tells the session, then each tells the two joined, as the header read is held, so that a change of isBusy shows while gh takes seconds", async () => {
  const { session, told, asks, calls } = sessionWith();
  const read = session.readHeader();
  asks[0]?.({ branch: "main" });
  await read;
  await session.tellStatus({ isBusy: true });
  expect([told, calls]).toEqual([
    [
      { isBusy: false, branch: "main" },
      { isBusy: true, branch: "main" },
    ],
    ["forget", "header"],
  ]);
});

test("Given a busy session, when it's told idle, then the pull request is forgotten and the header read again", async () => {
  const { session, told, asks, calls } = sessionWith();
  await session.tellStatus({ isBusy: true });
  const idle = session.tellStatus({ isBusy: false });
  asks[0]?.({ branch: "feature" });
  await idle;
  expect([told.at(-1), calls]).toEqual([
    { isBusy: false, branch: "feature" },
    ["forget", "header"],
  ]);
});

test("Given a header still being read, when another read is asked and the first answers last, then the first isn't kept or told", async () => {
  const { session, told, asks } = sessionWith();
  const first = session.readHeader();
  const second = session.readHeader();
  asks[1]?.({ branch: "new" });
  await second;
  asks[0]?.({ branch: "old" });
  await first;
  expect([told, session.shown()]).toEqual([
    [{ isBusy: false, branch: "new" }],
    { isBusy: false, branch: "new" },
  ]);
});

test("Given a header read that fails for a reason no one expects, when it's read, then the reason is printed and the page is told a header with no branch", async () => {
  const printed = spyOn(console, "error").mockImplementation(() => {});
  const told: Header[] = [];
  const session = new Session({
    diffs: {
      header: () => Promise.reject(new Error("no such folder")),
      forgetPullRequest: () => {},
    },
    tell: (header) => told.push(header),
  });
  await session.readHeader();
  const lines = printed.mock.calls;
  printed.mockRestore();
  expect([told, lines]).toEqual([
    [{ isBusy: false }],
    [["spot: the header can't be read: Error: no such folder"]],
  ]);
});

const CONTEXT = { tokens: 1200, window: 200000, percent: 1 };

test("Given a context told, when the session is told with none said of it, then the context stays", async () => {
  const { session } = sessionWith();
  await session.tellStatus({ isBusy: false, context: CONTEXT });
  await session.tellStatus({ isBusy: true });
  expect(session.shown()).toEqual({ isBusy: true, context: CONTEXT });
});

test("Given a context told, when the session is told that there's none, then it's shown with no context", async () => {
  const { session, told } = sessionWith();
  await session.tellStatus({ isBusy: true, context: CONTEXT });
  await session.tellStatus({ isBusy: true, context: null });
  expect([session.shown(), told.at(-1)]).toStrictEqual([{ isBusy: true }, { isBusy: true }]);
});
