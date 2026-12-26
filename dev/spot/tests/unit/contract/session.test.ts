import { expect, test } from "bun:test";
import { WrongMessage } from "../../../../../plugins/spot/contract/message";
import { sessionOf, sessionStatusOf } from "../../../../../plugins/spot/contract/session";
import { thrown } from "../thrown";

const PULL = { number: 7, url: "https://github.com/o/r/pull/7", state: "open" } as const;
const CONTEXT = { tokens: 1200, window: 200000, percent: 1 };

const PULL_FORM =
  'a session\'s "pullRequest" must be { "number": <from 1>, "url": "https://...", "state": "open", "closed" or "merged" }, or left out';

test("Given an open pull request, when sessionOf reads it, then it gives it", () => {
  expect(sessionOf({ isBusy: false, pullRequest: PULL })).toEqual({
    isBusy: false,
    pullRequest: PULL,
  });
});

test("Given a merged pull request, when sessionOf reads it, then it gives it", () => {
  const merged = { ...PULL, state: "merged" } as const;
  expect(sessionOf({ isBusy: false, pullRequest: merged })).toEqual({
    isBusy: false,
    pullRequest: merged,
  });
});

test("Given a pull request of number 0, when sessionOf reads it, then it refuses, naming its form and the number", () => {
  expect(thrown(() => sessionOf({ isBusy: false, pullRequest: { ...PULL, number: 0 } }))).toEqual({
    type: WrongMessage,
    message: `${PULL_FORM}, not 0 at pullRequest.number`,
  });
});

test("Given a pull request of number 1.5, when sessionOf reads it, then it refuses, naming its form and the number", () => {
  expect(thrown(() => sessionOf({ isBusy: false, pullRequest: { ...PULL, number: 1.5 } }))).toEqual(
    { type: WrongMessage, message: `${PULL_FORM}, not 1.5 at pullRequest.number` },
  );
});

test("Given a pull request whose number is text, when sessionOf reads it, then it refuses, naming its form and the number", () => {
  expect(thrown(() => sessionOf({ isBusy: false, pullRequest: { ...PULL, number: "7" } }))).toEqual(
    { type: WrongMessage, message: `${PULL_FORM}, not "7" at pullRequest.number` },
  );
});

test("Given a pull request at an http address, when sessionOf reads it, then it refuses, naming its form and the address", () => {
  const url = "http://github.com/o/r/pull/7";
  expect(thrown(() => sessionOf({ isBusy: false, pullRequest: { ...PULL, url } }))).toEqual({
    type: WrongMessage,
    message: `${PULL_FORM}, not "${url}" at pullRequest.url`,
  });
});

test("Given a pull request whose url is no text, when sessionOf reads it, then it refuses, naming its form and the url", () => {
  expect(thrown(() => sessionOf({ isBusy: false, pullRequest: { ...PULL, url: 7 } }))).toEqual({
    type: WrongMessage,
    message: `${PULL_FORM}, not 7 at pullRequest.url`,
  });
});

test("Given a pull request in the state draft, when sessionOf reads it, then it refuses, naming its form and the state", () => {
  expect(
    thrown(() => sessionOf({ isBusy: false, pullRequest: { ...PULL, state: "draft" } })),
  ).toEqual({ type: WrongMessage, message: `${PULL_FORM}, not "draft" at pullRequest.state` });
});

test("Given a pull request of null, when sessionOf reads it, then it refuses, naming its form", () => {
  expect(thrown(() => sessionOf({ isBusy: false, pullRequest: null }))).toEqual({
    type: WrongMessage,
    message: `${PULL_FORM}, not null`,
  });
});

test("Given a session with every field, when sessionOf reads it, then it gives each field", () => {
  expect<unknown>(
    sessionOf({
      isBusy: true,
      branch: "main",
      pullRequest: PULL,
      context: CONTEXT,
      extra: 1,
    }),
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
    message: `a session must be a JSON object whose "isBusy" is true or false, not left out`,
  });
});

test("Given a list, when sessionOf reads it, then it refuses, naming isBusy", () => {
  expect(thrown(() => sessionOf([]))).toEqual({
    type: WrongMessage,
    message: `a session must be a JSON object whose "isBusy" is true or false, not []`,
  });
});

const BRANCH = 'a session\'s "branch" must be the name of a branch, or left out';

test("Given an empty branch, when sessionOf reads it, then it refuses, naming the branch", () => {
  expect(thrown(() => sessionOf({ isBusy: false, branch: "" }))).toEqual({
    type: WrongMessage,
    message: `${BRANCH}, not ""`,
  });
});

test("Given a branch that is no text, when sessionOf reads it, then it refuses, naming the branch", () => {
  expect(thrown(() => sessionOf({ isBusy: false, branch: 1 }))).toEqual({
    type: WrongMessage,
    message: `${BRANCH}, not 1`,
  });
});

test("Given a pull request that isn't one, when sessionOf reads it, then it refuses, naming its form", () => {
  expect(thrown(() => sessionOf({ isBusy: false, pullRequest: { number: 1 } }))).toEqual({
    type: WrongMessage,
    message: `${PULL_FORM}, not left out at pullRequest.url`,
  });
});

const CONTEXT_FORM =
  'a session\'s "context" must be { "tokens": <whole number from 0>, "window": <whole number from 1>, "percent": <whole number from 0 to 100> }, or left out';

test("Given a context of 101 percent, when sessionOf reads it, then it refuses, naming its form", () => {
  expect(thrown(() => sessionOf({ isBusy: false, context: { ...CONTEXT, percent: 101 } }))).toEqual(
    { type: WrongMessage, message: `${CONTEXT_FORM}, not 101 at context.percent` },
  );
});

test("Given a context of a window of 0, when sessionOf reads it, then it refuses, naming its form", () => {
  expect(thrown(() => sessionOf({ isBusy: false, context: { ...CONTEXT, window: 0 } }))).toEqual({
    type: WrongMessage,
    message: `${CONTEXT_FORM}, not 0 at context.window`,
  });
});

test("Given a context of -1 tokens, when sessionOf reads it, then it refuses, naming its form", () => {
  expect(thrown(() => sessionOf({ isBusy: false, context: { ...CONTEXT, tokens: -1 } }))).toEqual({
    type: WrongMessage,
    message: `${CONTEXT_FORM}, not -1 at context.tokens`,
  });
});

test("Given a context whose percent is text, when sessionOf reads it, then it refuses, naming its form", () => {
  expect(thrown(() => sessionOf({ isBusy: false, context: { ...CONTEXT, percent: "1" } }))).toEqual(
    { type: WrongMessage, message: `${CONTEXT_FORM}, not "1" at context.percent` },
  );
});

test("Given a context of 1.5 percent, when sessionOf reads it, then it refuses, naming its form", () => {
  expect(thrown(() => sessionOf({ isBusy: false, context: { ...CONTEXT, percent: 1.5 } }))).toEqual(
    { type: WrongMessage, message: `${CONTEXT_FORM}, not 1.5 at context.percent` },
  );
});

test("Given a context that is a list, when sessionOf reads it, then it refuses, naming its form", () => {
  expect(thrown(() => sessionOf({ isBusy: false, context: [] }))).toEqual({
    type: WrongMessage,
    message: `${CONTEXT_FORM}, not []`,
  });
});

test("Given what the mod tells of the session, when sessionStatusOf reads it, then it gives whether a turn runs and the context alone", () => {
  expect(sessionStatusOf({ isBusy: true, branch: "main", context: CONTEXT })).toEqual({
    isBusy: true,
    context: CONTEXT,
  });
});

test("Given a status that says nothing of a turn, when sessionStatusOf reads it, then it refuses it", () => {
  expect(thrown(() => sessionStatusOf({}))).toEqual({
    type: WrongMessage,
    message: 'a session must be a JSON object whose "isBusy" is true or false, not left out',
  });
});

test("Given a status whose context is null, when sessionStatusOf reads it, then it gives null, which takes the context away", () => {
  expect(sessionStatusOf({ isBusy: false, context: null })).toEqual({
    isBusy: false,
    context: null,
  });
});

test("Given a status whose context is no context, when sessionStatusOf reads it, then it refuses, naming what it takes", () => {
  expect(thrown(() => sessionStatusOf({ isBusy: false, context: 1 }))).toEqual({
    type: WrongMessage,
    message: `${CONTEXT_FORM.replace("or left out", "null, or left out")}, not 1`,
  });
});
