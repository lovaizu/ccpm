// What the page's header shows of the Claude Code session, and which part of it the mod tells.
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

const whole = (from: number) => v.pipe(v.number(), v.integer(), v.minValue(from));

/**
 * How much of the context window is used: the `tokens` that the last answer was given, the
 * `window` of the session's model in tokens, and `percent`, the tokens over the window as Claude
 * Code's status line gives it.
 */
const ContextUsed = JsonObject({
  tokens: whole(0),
  window: whole(1),
  percent: v.pipe(whole(0), v.maxValue(100)),
});

const BUSY = 'a session must be a JSON object whose "isBusy" is true or false';
const BRANCH = 'a session\'s "branch" must be the name of a branch, or left out';

/** The session as the header shows it: `isBusy` while a turn of the main conversation runs. */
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

/**
 * What the mod tells of the session, as the server reads the rest of the header itself. A `context`
 * left out leaves the server's as it stands, and null takes it away.
 */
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
