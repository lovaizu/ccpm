import { expect, test } from "bun:test";
import { WrongMessage } from "../../../../../plugins/spot/server/message";
import { isPullRequest, sessionOf } from "../../../../../plugins/spot/server/session";
import { thrown } from "../thrown";

const PULL = { number: 7, url: "https://github.com/o/r/pull/7", state: "open" };
const CONTEXT = { tokens: 1200, window: 200000, percent: 1 };

test("Given an open pull request, when isPullRequest reads it, then it is one", () => {
  expect(isPullRequest(PULL)).toBe(true);
});

test("Given a merged pull request, when isPullRequest reads it, then it is one", () => {
  expect(isPullRequest({ ...PULL, state: "merged" })).toBe(true);
});

test("Given a pull request of number 0, when isPullRequest reads it, then it is none", () => {
  expect(isPullRequest({ ...PULL, number: 0 })).toBe(false);
});

test("Given a pull request of number 1.5, when isPullRequest reads it, then it is none", () => {
  expect(isPullRequest({ ...PULL, number: 1.5 })).toBe(false);
});

test("Given a pull request whose number is text, when isPullRequest reads it, then it is none", () => {
  expect(isPullRequest({ ...PULL, number: "7" })).toBe(false);
});

test("Given a pull request at an http address, when isPullRequest reads it, then it is none", () => {
  expect(isPullRequest({ ...PULL, url: "http://github.com/o/r/pull/7" })).toBe(false);
});

test("Given a pull request whose url is no text, when isPullRequest reads it, then it is none", () => {
  expect(isPullRequest({ ...PULL, url: 7 })).toBe(false);
});

test("Given a pull request in the state draft, when isPullRequest reads it, then it is none", () => {
  expect(isPullRequest({ ...PULL, state: "draft" })).toBe(false);
});

test("Given null, when isPullRequest reads it, then it is none", () => {
  expect(isPullRequest(null)).toBe(false);
});

test("Given a session with every field, when sessionOf reads it, then it gives each field", () => {
  expect(
    sessionOf({
      isBusy: true,
      branch: "main",
      pullRequest: PULL,
      context: CONTEXT,
      extra: 1,
    }) as unknown,
  ).toEqual({ isBusy: true, branch: "main", pullRequest: PULL, context: CONTEXT });
});

test("Given a session with isBusy alone, when sessionOf reads it, then it gives isBusy alone", () => {
  expect(sessionOf({ isBusy: false })).toEqual({ isBusy: false });
});

test("Given a context used to the full window, when sessionOf reads it, then it gives 100 percent", () => {
  const full = { tokens: 200000, window: 200000, percent: 100 };
  expect(sessionOf({ isBusy: false, context: full })).toEqual({ isBusy: false, context: full });
});

test("Given a session with no isBusy, when sessionOf reads it, then it refuses, naming isBusy", () => {
  expect(thrown(() => sessionOf({}))).toEqual({
    type: WrongMessage,
    message: 'a session must be a JSON object whose "isBusy" is true or false',
  });
});

test("Given a list, when sessionOf reads it, then it refuses, naming isBusy", () => {
  expect(thrown(() => sessionOf([]))).toEqual({
    type: WrongMessage,
    message: 'a session must be a JSON object whose "isBusy" is true or false',
  });
});

const BRANCH = 'a session\'s "branch" must be the name of a branch, or left out';

test("Given an empty branch, when sessionOf reads it, then it refuses, naming the branch", () => {
  expect(thrown(() => sessionOf({ isBusy: false, branch: "" }))).toEqual({
    type: WrongMessage,
    message: BRANCH,
  });
});

test("Given a branch that is no text, when sessionOf reads it, then it refuses, naming the branch", () => {
  expect(thrown(() => sessionOf({ isBusy: false, branch: 1 }))).toEqual({
    type: WrongMessage,
    message: BRANCH,
  });
});

test("Given a pull request that isn't one, when sessionOf reads it, then it refuses, naming its form", () => {
  expect(thrown(() => sessionOf({ isBusy: false, pullRequest: { number: 1 } }))).toEqual({
    type: WrongMessage,
    message:
      'a session\'s "pullRequest" must be { "number": <from 1>, "url": "https://...", "state": "open", "closed" or "merged" }, or left out',
  });
});

const CONTEXT_FORM =
  'a session\'s "context" must be { "tokens": <whole number from 0>, "window": <whole number from 1>, "percent": <whole number from 0 to 100> }, or left out';

test("Given a context of 101 percent, when sessionOf reads it, then it refuses, naming its form", () => {
  expect(thrown(() => sessionOf({ isBusy: false, context: { ...CONTEXT, percent: 101 } }))).toEqual(
    { type: WrongMessage, message: CONTEXT_FORM },
  );
});

test("Given a context of a window of 0, when sessionOf reads it, then it refuses, naming its form", () => {
  expect(thrown(() => sessionOf({ isBusy: false, context: { ...CONTEXT, window: 0 } }))).toEqual({
    type: WrongMessage,
    message: CONTEXT_FORM,
  });
});

test("Given a context of -1 tokens, when sessionOf reads it, then it refuses, naming its form", () => {
  expect(thrown(() => sessionOf({ isBusy: false, context: { ...CONTEXT, tokens: -1 } }))).toEqual({
    type: WrongMessage,
    message: CONTEXT_FORM,
  });
});

test("Given a context whose percent is text, when sessionOf reads it, then it refuses, naming its form", () => {
  expect(thrown(() => sessionOf({ isBusy: false, context: { ...CONTEXT, percent: "1" } }))).toEqual(
    { type: WrongMessage, message: CONTEXT_FORM },
  );
});

test("Given a context of 1.5 percent, when sessionOf reads it, then it refuses, naming its form", () => {
  expect(thrown(() => sessionOf({ isBusy: false, context: { ...CONTEXT, percent: 1.5 } }))).toEqual(
    { type: WrongMessage, message: CONTEXT_FORM },
  );
});

test("Given a context that is a list, when sessionOf reads it, then it refuses, naming its form", () => {
  expect(thrown(() => sessionOf({ isBusy: false, context: [] }))).toEqual({
    type: WrongMessage,
    message: CONTEXT_FORM,
  });
});
