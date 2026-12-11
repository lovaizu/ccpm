// What passes between the page and the mod: each command that the page sends, its answers to a
// card among them, held until the mod takes it, and each event that the page is sent on its stream.
import { questionsIn, type Question } from "./choice";
import { isObject, isText, WrongMessage } from "./message";
import {
  isDecision,
  isPermissionRequest,
  type Decision,
  type PermissionRequest,
} from "./permission";
import { STATES, type Ending, type State } from "./thread";

/** A command of the page, as the mod takes it. Also in the mod, as hooks/register.ts's Command. */
export type Command = { id: string; command: string; params: Record<string, unknown> };

const NAME = /^[a-z][a-z-]*$/;
// A stream with nothing to send is cut by proxies and browsers that wait too long, so a comment
// goes on it this often.
const KEEP_ALIVE_MS = 10_000;

// One server-sent event, as the page's api/server.ts reads it.
function eventText(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

/**
 * Gives the JSON object of `text`. Throws WrongMessage, saying that `what` must be one, for any
 * other text.
 */
export function objectOf(text: string, what: string): Record<string, unknown> {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new WrongMessage(`${what} must be JSON`);
  }
  if (!isObject(value)) throw new WrongMessage(`${what} must be a JSON object`);
  return value;
}

function idOf(id: unknown, what: string): string {
  if (typeof id !== "string") throw new WrongMessage(`${what}'s "id" must be a command's id`);
  return id;
}

/**
 * Gives the command and its parameters of a page's JSON, `{ "command": <name>, "params": {...} }`,
 * the name of lowercase letters and hyphens. Throws WrongMessage, naming what it accepts, for any
 * other text.
 */
export function commandOf(text: string): Omit<Command, "id"> {
  const { command, params } = objectOf(text, "a command");
  if (typeof command !== "string" || !NAME.test(command)) {
    throw new WrongMessage(
      'a command\'s "command" must be a name of lowercase letters and hyphens',
    );
  }
  if (!isObject(params)) throw new WrongMessage('a command\'s "params" must be a JSON object');
  return { command, params };
}

/**
 * Gives the id and the result of the mod's JSON, `{ "id": <a command's id>, "result": <any> }`.
 * Throws WrongMessage, naming what it accepts, for any other text.
 */
export function resultOf(text: string): { id: string; result: unknown } {
  const { id, result } = objectOf(text, "a result");
  return { id: idOf(id, "a result"), result };
}

function endingIn(message: Record<string, unknown>): Ending | undefined {
  const { failed, stopped } = message;
  if (failed !== undefined && stopped !== undefined) return undefined;
  if (stopped === true) return { stopped };
  if (typeof failed === "string" && failed.trim() !== "") return { failed: failed.trim() };
  return undefined;
}

/**
 * Gives the id and how the work ended of the mod's JSON, `{ "id": <a command's id>, "failed":
 * <text> }` with why the work on that command's comment or reply failed, its spaces at either end
 * left off, or `{ "id": <a command's id>, "stopped": true }` where the user stopped it. Throws
 * WrongMessage, naming what it accepts, for any other text, and for a failure of no text.
 */
export function endingOf(text: string): { id: string; ending: Ending } {
  const message = objectOf(text, "an ending");
  const id = idOf(message.id, "an ending");
  const ending = endingIn(message);
  if (ending === undefined) {
    throw new WrongMessage(
      'an ending must hold one of "failed", the text of why the work failed, or "stopped": true',
    );
  }
  return { id, ending };
}

/**
 * Gives the id and where it stands of the mod's JSON, `{ "id": <a command's id>, "state":
 * "waiting" }`, `"doing"`, or `"done"`. Throws WrongMessage, naming what it accepts, for any other
 * text.
 */
export function stateOf(text: string): { id: string; state: State } {
  const message = objectOf(text, "a state");
  const id = idOf(message.id, "a state");
  const { state } = message;
  if (!STATES.includes(state as never)) {
    throw new WrongMessage('a state\'s "state" must be "waiting", "doing", or "done"');
  }
  return { id, state: state as State };
}

/**
 * Gives the id and the message of the mod's JSON, a worker's message in the thread of that
 * command's comment or reply: `{ "id": <a command's id>, "text": <text> }`, its spaces at either end
 * left off, or `{ "id": <a command's id>, "questions": [...] }`, a card of questions as questionsIn
 * of choice.ts reads them. Throws WrongMessage, naming what it accepts, for any other text, and for
 * words of no text.
 */
export function messageOf(text: string): {
  id: string;
  message: { text: string } | { questions: Question[] };
} {
  const message = objectOf(text, "a message");
  const id = idOf(message.id, "a message");
  if (message.questions !== undefined && message.text === undefined) {
    return { id, message: { questions: questionsIn(message.questions) } };
  }
  const said = message.text;
  if (message.questions !== undefined || typeof said !== "string" || said.trim() === "") {
    throw new WrongMessage(
      'a message must hold one of "text", the words that the worker wrote, or "questions", its card',
    );
  }
  return { id, message: { text: said.trim() } };
}

function requestOf(request: unknown, what: string): string {
  if (!isText(request)) {
    throw new WrongMessage(`${what}'s "request" must be the id that the mod gave the request`);
  }
  return request;
}

/**
 * Gives the id and the request of the mod's JSON, `{ "id": <a command's id>, "request": <its id>,
 * "tool": <the tool's name>, "input": {...} }`, with a permission request that a turn or a subagent
 * working on that command made. Throws WrongMessage, naming what it accepts, for any other text.
 */
export function permissionAskedOf(text: string): { id: string; asked: PermissionRequest } {
  const { id, request, tool, input } = objectOf(text, "a permission request");
  const asked = { request, tool, input };
  if (!isPermissionRequest(asked)) {
    throw new WrongMessage(
      'a permission request must be { "id": <a command\'s id>, "request": <its id>, "tool": <the tool\'s name>, "input": <the tool\'s arguments, a JSON object> }',
    );
  }
  return { id: idOf(id, "a permission request"), asked };
}

/**
 * Gives the id and the request of the mod's JSON, `{ "id": <a command's id>, "request": <its id> }`,
 * with a permission request that was settled elsewhere than on the page. Throws WrongMessage, naming
 * what it accepts, for any other text.
 */
export function permissionEndOf(text: string): { id: string; request: string } {
  const message = objectOf(text, "an ended permission request");
  return {
    id: idOf(message.id, "an ended permission request"),
    request: requestOf(message.request, "an ended permission request"),
  };
}

/**
 * Gives the id, the request, and the decision of the page's JSON, `{ "id": <a command's id>,
 * "request": <its id>, "decision": "allow" or "deny" }`. Throws WrongMessage, naming what it
 * accepts, for any other text.
 */
export function permittedOf(text: string): { id: string; request: string; decision: Decision } {
  const message = objectOf(text, "a decision");
  const { decision } = message;
  if (!isDecision(decision)) {
    throw new WrongMessage('a decision\'s "decision" must be "allow" or "deny"');
  }
  return {
    id: idOf(message.id, "a decision"),
    request: requestOf(message.request, "a decision"),
    decision,
  };
}

/** Gives whether a command's result is a refusal, `{ "error": <why> }`, as the mod writes one. */
export function isRefusal(result: unknown): result is { error: string } {
  return isObject(result) && typeof result.error === "string";
}

/** The commands held for the mod and the pages that follow the stream of events. */
export class Relay {
  #held: Command[] = [];
  #pages = new Set<ReadableStreamDefaultController<string>>();

  /** Holds the command for the mod, its result coming back under its id. */
  hold(command: Command): void {
    this.#held.push(command);
  }

  /** Gives each command held, in the order the page sent them, and holds none after. */
  take(): Command[] {
    return this.#held.splice(0);
  }

  /** Sends the event, its data as JSON, to each page that follows the stream. */
  tell(event: string, data: unknown): void {
    const message = eventText(event, data);
    for (const page of this.#pages) page.enqueue(message);
  }

  /**
   * Gives a page's stream of server-sent events, which starts with the event `ready`, its data
   * `ready`, and ends when `signal` aborts.
   */
  stream(signal: AbortSignal, ready: unknown): ReadableStream<string> {
    const pages = this.#pages;
    let beat: ReturnType<typeof setInterval>;
    return new ReadableStream<string>({
      start(page) {
        pages.add(page);
        page.enqueue(eventText("ready", ready));
        beat = setInterval(() => page.enqueue(": keep-alive\n\n"), KEEP_ALIVE_MS);
        signal.addEventListener("abort", () => {
          clearInterval(beat);
          pages.delete(page);
          page.close();
        });
      },
    });
  }
}
