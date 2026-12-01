// The form of what the page's header shows of the Claude Code session, and its check: whether a turn
// runs, the branch checked out, its pull request, and how much of the context is used. The mod,
// which tells it, and the page, which reads it, import it too, so it uses only what JavaScript
// itself has.
import { isObject, WrongMessage } from "./message";

/** The pull request of the branch checked out: its number, its address, and whether it's open. */
export type PullRequest = { number: number; url: string; state: "open" | "closed" | "merged" };

/**
 * How much of the context window is used: the `tokens` that the last answer was given, the
 * `window` of the session's model in tokens, and `percent`, the tokens over the window as Claude
 * Code's status line gives it, a whole number from 0 to 100.
 */
type ContextUsed = { tokens: number; window: number; percent: number };

/**
 * The session as the header shows it: `isBusy` while a turn of the main conversation runs; the
 * `branch` checked out, absent where none is, as on a detached HEAD; its `pullRequest`, absent where
 * it has none or GitHub CLI can't tell; and `context`, how much of the context window is used,
 * absent until Claude Code's first answer since the session started, cleared or compacted.
 */
export type Session = {
  isBusy: boolean;
  branch?: string;
  pullRequest?: PullRequest;
  context?: ContextUsed;
};

const STATES: readonly unknown[] = ["open", "closed", "merged"] satisfies PullRequest["state"][];

/**
 * Gives whether `value` is a pull request: a whole `number` from 1, a `url` that starts with
 * `https://`, and a `state` of `open`, `closed` or `merged`.
 */
export function isPullRequest(value: unknown): value is PullRequest {
  return (
    isObject(value) &&
    typeof value.number === "number" &&
    Number.isInteger(value.number) &&
    value.number >= 1 &&
    typeof value.url === "string" &&
    value.url.startsWith("https://") &&
    STATES.includes(value.state)
  );
}

function isWhole(value: unknown, from: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= from;
}

function isContextUsed(value: unknown): value is ContextUsed {
  return (
    isObject(value) &&
    isWhole(value.tokens, 0) &&
    isWhole(value.window, 1) &&
    isWhole(value.percent, 0) &&
    value.percent <= 100
  );
}

/**
 * Gives the session of a JSON value, `{ "isBusy": <boolean>, "branch"?: <name>, "pullRequest"?:
 * { "number": <number>, "url": "https://...", "state": "open" | "closed" | "merged" }, "context"?:
 * { "tokens": <number>, "window": <number>, "percent": <percentage> } }`, as the mod tells it and
 * the page reads it. Throws WrongMessage, naming what it accepts, for any other.
 */
export function sessionOf(value: unknown): Session {
  if (!isObject(value) || typeof value.isBusy !== "boolean") {
    throw new WrongMessage('a session must be a JSON object whose "isBusy" is true or false');
  }
  const { isBusy, branch, pullRequest, context } = value;
  if (branch !== undefined && (typeof branch !== "string" || branch === "")) {
    throw new WrongMessage('a session\'s "branch" must be the name of a branch, or left out');
  }
  if (pullRequest !== undefined && !isPullRequest(pullRequest)) {
    throw new WrongMessage(
      'a session\'s "pullRequest" must be { "number": <from 1>, "url": "https://...", "state": "open", "closed" or "merged" }, or left out',
    );
  }
  if (context !== undefined && !isContextUsed(context)) {
    throw new WrongMessage(
      'a session\'s "context" must be { "tokens": <whole number from 0>, "window": <whole number from 1>, "percent": <whole number from 0 to 100> }, or left out',
    );
  }
  return {
    isBusy,
    ...(branch !== undefined && { branch }),
    ...(pullRequest !== undefined && { pullRequest }),
    ...(context !== undefined && { context }),
  };
}
