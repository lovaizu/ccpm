import { expect, test } from "bun:test";
import { headerOf } from "../../../../../plugins/spot/hooks/header";
import { engineFor, type CallName } from "./engine";

// The header that headerOf gives where git, gh, and the session's usage answer by the records.
async function headerWith(git: CallName, gh: CallName | undefined, usage: CallName) {
  const engine = engineFor(() => {});
  engine.answer("process.run git", git);
  if (gh !== undefined) engine.answer("process.run gh", gh);
  engine.answer("session.usage", usage);
  return { header: await headerOf(engine.$), engine };
}

const CONTEXT = { tokens: 44515, window: 1000000, percent: 4 };

test("Given a branch with an open pull request and a turn's usage, when the header is read, then it shows the branch, the pull request and the context used", async () => {
  const { header, engine } = await headerWith(
    "process.run, git branch on a branch",
    "process.run, gh pr view of an open pull request",
    "session.usage, after a turn",
  );
  expect([header, engine.calls]).toEqual([
    {
      branch: "master",
      pullRequest: { number: 116, url: "https://github.com/lovaizu/ccpm/pull/116", state: "open" },
      context: CONTEXT,
    },
    [
      { call: "process.run", args: [["git", "branch", "--show-current"]] },
      {
        call: "process.run",
        args: [["gh", "pr", "view", "--json", "number,url,state"], { timeoutMs: 10_000 }],
      },
      { call: "session.usage", args: [] },
    ],
  ]);
});

test("Given a merged pull request, when the header is read, then its state is merged", async () => {
  const { header } = await headerWith(
    "process.run, git branch on a branch",
    "process.run, gh pr view of a merged pull request",
    "session.usage, after a turn",
  );
  expect(header.pullRequest).toEqual({
    number: 131,
    url: "https://github.com/lovaizu/ccpm/pull/131",
    state: "merged",
  });
});

test("Given a closed pull request, when the header is read, then its state is closed", async () => {
  const { header } = await headerWith(
    "process.run, git branch on a branch",
    "process.run, gh pr view of a closed pull request",
    "session.usage, after a turn",
  );
  expect(header.pullRequest).toEqual({
    number: 105,
    url: "https://github.com/lovaizu/ccpm/pull/105",
    state: "closed",
  });
});

test("Given a repository with no remote and no turn yet, when the header is read, then it shows the branch alone", async () => {
  const { header } = await headerWith(
    "process.run, git branch on a branch",
    "process.run, gh pr view with no remote",
    "session.usage, before any turn",
  );
  expect(header).toEqual({ branch: "master" });
});

test("Given gh isn't installed, when the header is read, then it shows no pull request", async () => {
  const { header } = await headerWith(
    "process.run, git branch on a branch",
    "process.run, a command that isn't installed",
    "session.usage, after a turn",
  );
  expect(header).toEqual({ branch: "master", context: CONTEXT });
});

test("Given GitHub doesn't answer gh in time, when the header is read, then it shows no pull request", async () => {
  const { header } = await headerWith(
    "process.run, git branch on a branch",
    "process.run, past its timeout",
    "session.usage, after a turn",
  );
  expect(header).toEqual({ branch: "master", context: CONTEXT });
});

test("Given a detached HEAD, when the header is read, then it shows no branch and asks gh nothing", async () => {
  const { header, engine } = await headerWith(
    "process.run, git branch on a detached HEAD",
    undefined,
    "session.usage, after a turn",
  );
  expect([header, engine.calls.length]).toEqual([{ context: CONTEXT }, 2]);
});

test("Given a folder outside a repository, when the header is read, then it shows no branch", async () => {
  const { header } = await headerWith(
    "process.run, git branch outside a repository",
    undefined,
    "session.usage, before any turn",
  );
  expect(header).toEqual({});
});

// The header that headerOf gives on a branch after a turn, where gh writes `stdout` as it exits 0.
async function headerWithGh(stdout: string) {
  const engine = engineFor(() => {});
  engine.answer("process.run git", "process.run, git branch on a branch");
  engine.answerWith("process.run gh", "process.run, gh pr view of an open pull request", {
    stdout,
  });
  engine.answer("session.usage", "session.usage, after a turn");
  return headerOf(engine.$);
}

test("Given gh's output that isn't JSON, when the header is read, then it shows no pull request", async () => {
  expect(await headerWithGh("#116 Open\n")).toEqual({ branch: "master", context: CONTEXT });
});

test("Given gh's JSON that names no pull request, when the header is read, then it shows no pull request", async () => {
  expect(await headerWithGh("{}\n")).toEqual({ branch: "master", context: CONTEXT });
});
