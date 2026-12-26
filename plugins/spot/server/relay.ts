// What passes between the page and the mod.
import * as v from "../packages/valibot.js";
import type { EventName, Ready, ServerEvents } from "../contract/events";
import { jsonOf, JsonObject, JsonRecord, parsed } from "../contract/message";
import { CommandId } from "../contract/thread";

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

const NAME = 'a command\'s "command" must be a name of lowercase letters and hyphens';

export function commandOf(text: string): Command {
  // The page makes the id, so that it waits for the result before the result can come.
  return parsed(
    JsonObject(
      {
        id: CommandId("a command"),
        command: v.pipe(v.string(NAME), v.regex(/^[a-z][a-z-]*$/, NAME)),
        params: JsonRecord('a command\'s "params" must be a JSON object'),
      },
      "a command must be a JSON object",
    ),
    jsonOf(text, "a command"),
  );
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
