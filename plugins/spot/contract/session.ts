import * as v from "../packages/valibot.js";
import { JsonObject, parsed } from "./message";

const PULL_REQUEST =
  'a session\'s "pullRequest" must be { "number": <from 1>, "url": "https://...", "state": "open", "closed" or "merged" }, or left out';

export const PULL_REQUEST_FIELDS = {
  number: v.pipe(v.number(), v.integer(), v.minValue(1)),
  url: v.pipe(v.string(), v.startsWith("https://")),
  state: v.picklist(["open", "closed", "merged"]),
};

const PullRequest = JsonObject(PULL_REQUEST_FIELDS);

export type PullRequest = v.InferOutput<typeof PullRequest>;

const CONTEXT_FORM =
  'a session\'s "context" must be { "tokens": <whole number from 0>, "window": <whole number from 1>, "percent": <whole number from 0 to 100> }';
const CONTEXT = `${CONTEXT_FORM}, or left out`;
const CONTEXT_TOLD = `${CONTEXT_FORM}, null, or left out`;

const wholeFrom = (from: number) => v.pipe(v.number(), v.integer(), v.minValue(from));

const tokenCount = wholeFrom(0);
const windowTokens = wholeFrom(1);
const percentOfWindow = v.pipe(wholeFrom(0), v.maxValue(100));

const ContextUsed = JsonObject({
  tokens: tokenCount,
  window: windowTokens,
  percent: percentOfWindow,
});

const BUSY = 'a session must be a JSON object whose "isBusy" is true or false';
const BRANCH = 'a session\'s "branch" must be the name of a branch, or left out';

const SESSION = {
  isBusy: v.boolean(BUSY),
  branch: v.optional(v.pipe(v.string(BRANCH), v.nonEmpty(BRANCH))),
  pullRequest: v.optional(v.message(PullRequest, PULL_REQUEST)),
  context: v.optional(v.message(ContextUsed, CONTEXT)),
};

const Session = JsonObject(SESSION, BUSY);

export type Session = v.InferOutput<typeof Session>;

export function sessionOf(value: unknown): Session {
  return parsed(Session, value);
}

const SessionStatus = JsonObject(
  {
    isBusy: SESSION.isBusy,
    context: v.optional(v.message(v.nullable(ContextUsed), CONTEXT_TOLD)),
  },
  BUSY,
);

export type SessionStatus = v.InferOutput<typeof SessionStatus>;

export function sessionStatusOf(value: unknown): SessionStatus {
  return parsed(SessionStatus, value);
}
