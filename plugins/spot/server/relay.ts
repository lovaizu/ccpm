// What passes between the page and the mod. The page imports it too, so it uses only what
// JavaScript and the plugin's own files have.
import * as v from "../packages/valibot.js";
import type { EventName, Ready, ServerEvents } from "./events";
import { jsonOf, JsonObject, JsonRecord, parsed, Text, Words } from "./message";
import { Decision, PermissionRequest } from "./permission";
import { saidIn, State, type Ending, type Said } from "./thread";

/** A command of the page, as the mod takes it. Also in the mod, as hooks/register.ts's Command. */
export type Command = { id: string; command: string; params: Record<string, unknown> };

// A stream with nothing to send is cut by proxies and browsers that wait too long, so a comment
// goes on it this often.
const KEEP_ALIVE_MS = 10_000;

// Claude Code gives the mod no answer longer than 4 MiB.
const MOST_TAKEN_BYTES = 3 * 1024 * 1024;

const encoder = new TextEncoder();

// One server-sent event, as the page's api/server.ts reads it.
function eventText<E extends EventName>(event: E, data: ServerEvents[E]): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

function fieldsOf<const TEntries extends v.ObjectEntries>(
  message: unknown,
  what: string,
  entries: TEntries,
) {
  return parsed(JsonObject(entries, `${what} must be a JSON object`), message);
}

const commandId = (what: string) => v.string(`${what}'s "id" must be a command's id`);

function idIn(message: unknown, what: string): string {
  return fieldsOf(message, what, { id: commandId(what) }).id;
}

const requestId = (what: string) =>
  Text(`${what}'s "request" must be the id that the mod gave the request`);

const NAME = 'a command\'s "command" must be a name of lowercase letters and hyphens';

export function commandOf(text: string): Command {
  // The page makes the id, so that it waits for the result before the result can come.
  return fieldsOf(jsonOf(text, "a command"), "a command", {
    id: commandId("a command"),
    command: v.pipe(v.string(NAME), v.regex(/^[a-z][a-z-]*$/, NAME)),
    params: JsonRecord('a command\'s "params" must be a JSON object'),
  });
}

/** A part of a command's answer that comes before its result. */
export function partOf(text: string): { id: string; part?: unknown } {
  return fieldsOf(jsonOf(text, "a part"), "a part", {
    id: commandId("a part"),
    part: v.optional(v.unknown()),
  });
}

export function resultOf(text: string): { id: string; result?: unknown } {
  return fieldsOf(jsonOf(text, "a result"), "a result", {
    id: commandId("a result"),
    result: v.optional(v.unknown()),
  });
}

const Ended = v.union([
  v.object({ failed: Words(), stopped: v.optional(v.undefined()) }),
  v.object({ stopped: v.literal(true), failed: v.optional(v.undefined()) }),
]);

export function endingOf(text: string): { id: string; ending: Ending } {
  const message = jsonOf(text, "an ending");
  const id = idIn(message, "an ending");
  const ending = parsed(
    Ended,
    message,
    'an ending must hold one of "failed", the text of why the work failed, or "stopped": true',
  );
  return {
    id,
    ending: ending.stopped === true ? { stopped: true } : { failed: ending.failed },
  };
}

export function stateOf(text: string): { id: string; state: State } {
  return fieldsOf(jsonOf(text, "a state"), "a state", {
    id: commandId("a state"),
    state: v.message(State, 'a state\'s "state" must be "waiting", "doing", or "done"'),
  });
}

export function messageOf(text: string): { id: string; message: Said } {
  const message = jsonOf(text, "a message");
  return {
    id: idIn(message, "a message"),
    message: saidIn(
      message,
      'a message must hold one of "text", the words that the worker wrote, or "questions", its card',
    ),
  };
}

export function permissionAskedOf(text: string): { id: string; asked: PermissionRequest } {
  const message = jsonOf(text, "a permission request");
  const asked = parsed(
    PermissionRequest,
    message,
    'a permission request must be { "id": <a command\'s id>, "request": <its id>, "tool": <the tool\'s name>, "input": <the tool\'s arguments, a JSON object> }',
  );
  return { id: idIn(message, "a permission request"), asked };
}

export function permissionEndOf(text: string): { id: string; request: string } {
  const what = "an ended permission request";
  return fieldsOf(jsonOf(text, what), what, { id: commandId(what), request: requestId(what) });
}

export function permittedOf(text: string): { id: string; request: string; decision: Decision } {
  return fieldsOf(jsonOf(text, "a decision"), "a decision", {
    decision: v.message(Decision, 'a decision\'s "decision" must be "allow" or "deny"'),
    id: commandId("a decision"),
    request: requestId("a decision"),
  });
}

const Refusal = JsonObject({ error: v.string() });

export function whyRefused(result: unknown): string | undefined {
  const refused = v.safeParse(Refusal, result);
  return refused.success ? refused.output.error : undefined;
}

/** The commands held for the mod and the pages that follow the stream of events. */
export class Relay {
  #held: Command[] = [];
  #pages = new Set<ReadableStreamDefaultController<string>>();

  hold(command: Command): void {
    this.#held.push(command);
  }

  // The passages of a long file each carry the whole file, so together they may pass the bound.
  take(): Command[] {
    let bytes = 0;
    const past = this.#held.findIndex((command, at) => {
      bytes += encoder.encode(JSON.stringify(command)).length;
      return at > 0 && bytes > MOST_TAKEN_BYTES;
    });
    return this.#held.splice(0, past === -1 ? this.#held.length : past);
  }

  tell<E extends EventName>(event: E, data: ServerEvents[E]): void {
    const message = eventText(event, data);
    for (const page of this.#pages) page.enqueue(message);
  }

  stream(signal: AbortSignal, ready: Ready): ReadableStream<string> {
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
