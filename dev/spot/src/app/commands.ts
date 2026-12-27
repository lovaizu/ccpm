// When a command goes, and when it settles.
import { v4 as uuidv4 } from "uuid";
import { type PageCommand, whyRefused } from "../../../../plugins/spot/contract/commands";
import type { Client } from "../api/client";

type Hearing = { onSent?: (id: string) => void; onPart?: (part: unknown) => void };

type Waiter = Pick<Hearing, "onPart"> & {
  resolve: (result: unknown) => void;
  reject: (error: Error) => void;
};

export type Ask = (command: PageCommand, hearing?: Hearing) => Promise<unknown>;

export type Commands = {
  ask: Ask;
  open(): void;
  /** Fails each command that waits, and each asked until the link opens again, with `message`. */
  abandon(message: string): void;
  /** Each page that follows the stream is told every part, of ids that it didn't send too. */
  takePart(id: string, part: unknown): void;
  /** Each page that follows the stream is told every result, of ids that it didn't send too. */
  settle(id: string, result: unknown): void;
};

// A comment or reply sent again keeps its id, as its thread holds it under that id.
function idOf(command: PageCommand): string {
  return command.command === "again" ? command.params.exchange : uuidv4();
}

export function makeCommands(client: Client): Commands {
  const waiting = new Map<string, Waiter>();
  // What each command waits on before it goes, as the server tells a result only to the pages that
  // follow the stream when it comes: kept while the link stands, and refused with why it ended
  // while it stays ended. It's held beside the link's state, as a computation that asks would read
  // that signal, and load again as the link changes and not only as its own sources do.
  let opened = untilOpen();

  function untilOpen(): PromiseWithResolvers<void> {
    const until = Promise.withResolvers<void>();
    // A page that sends no command leaves the refusal unheard, and the browser would log it.
    until.promise.catch(() => undefined);
    return until;
  }

  return {
    // The page waits under the id before it sends, as the stream may bring the result before the
    // server answers the command.
    async ask(command, { onSent, onPart } = {}) {
      await opened.promise;
      const id = idOf(command);
      const result = new Promise((resolve, reject) => waiting.set(id, { onPart, resolve, reject }));
      // The link may end while the command goes to the server, before anyone awaits the result.
      result.catch(() => undefined);
      await client.command(id, command);
      onSent?.(id);
      return result;
    },
    open() {
      // The calls that waited for it, then each call after.
      opened.resolve();
      opened = untilOpen();
      opened.resolve();
    },
    abandon(message) {
      // The calls that waited for a stream that never stood, then each call after.
      opened.reject(new Error(message));
      opened = untilOpen();
      opened.reject(new Error(message));
      for (const waiter of waiting.values()) waiter.reject(new Error(message));
      waiting.clear();
    },
    takePart(id, part) {
      const waiter = waiting.get(id);
      try {
        waiter?.onPart?.(part);
      } catch (error) {
        /* istanbul ignore if -- each check of a part throws Error alone */
        if (!(error instanceof Error)) throw error;
        // A part that the page can't read fails its command alone, not the link.
        waiting.delete(id);
        waiter?.reject(error);
      }
    },
    settle(id, result) {
      const waiter = waiting.get(id);
      if (waiter === undefined) return;
      waiting.delete(id);
      const why = whyRefused(result);
      if (why === undefined) waiter.resolve(result);
      else waiter.reject(new Error(why));
    },
  };
}
