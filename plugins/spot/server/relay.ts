// What passes between the page and the mod: each command that the page sends, held until the mod
// takes it, and each event that the page is sent on its stream.

/** A command of the page, as the mod takes it. */
export type Command = { id: string; command: string; params: Record<string, unknown> };

/** A command or a result whose JSON the server can't take, named with what it accepts. */
export class WrongMessage extends Error {}

const NAME = /^[a-z][a-z-]*$/;
// A stream with nothing to send is cut by proxies and browsers that wait too long, so a comment
// goes on it this often.
const KEEP_ALIVE_MS = 10_000;

function objectOf(text: string, what: string): Record<string, unknown> {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new WrongMessage(`${what} must be JSON`);
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new WrongMessage(`${what} must be a JSON object`);
  }
  return value as Record<string, unknown>;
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
  if (typeof params !== "object" || params === null || Array.isArray(params)) {
    throw new WrongMessage('a command\'s "params" must be a JSON object');
  }
  return { command, params: params as Record<string, unknown> };
}

/**
 * Gives the id and the result of the mod's JSON, `{ "id": <a command's id>, "result": <any> }`.
 * Throws WrongMessage, naming what it accepts, for any other text.
 */
export function resultOf(text: string): { id: string; result: unknown } {
  const { id, result } = objectOf(text, "a result");
  if (typeof id !== "string") throw new WrongMessage("a result's \"id\" must be a command's id");
  return { id, result };
}

/** The commands held for the mod and the pages that follow the stream of events. */
export class Relay {
  #held: Command[] = [];
  #pages = new Set<ReadableStreamDefaultController<string>>();

  /** Holds the command for the mod, and gives the id that its result comes back under. */
  hold(command: Omit<Command, "id">): string {
    const id = crypto.randomUUID();
    this.#held.push({ id, ...command });
    return id;
  }

  /** Gives each command held, in the order the page sent them, and holds none after. */
  take(): Command[] {
    return this.#held.splice(0);
  }

  /** Sends the event, its data as JSON, to each page that follows the stream. */
  tell(event: string, data: unknown): void {
    const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const page of this.#pages) page.enqueue(message);
  }

  /**
   * Gives a page's stream of server-sent events, which starts with the event `ready` and ends when
   * `signal` aborts.
   */
  stream(signal: AbortSignal): ReadableStream<string> {
    const pages = this.#pages;
    let beat: ReturnType<typeof setInterval>;
    return new ReadableStream<string>({
      start(page) {
        pages.add(page);
        page.enqueue("event: ready\ndata: {}\n\n");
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
