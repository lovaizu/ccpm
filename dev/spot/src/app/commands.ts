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
  abandon(message: string): void;
  takePart(id: string, part: unknown): void;
  settle(id: string, result: unknown): void;
};

function idOf(command: PageCommand): string {
  return command.command === "again" ? command.params.exchange : uuidv4();
}

const keepRefusalQuiet = (promise: Promise<unknown>) => promise.catch(() => undefined);

export function makeCommands(client: Client): Commands {
  const waiting = new Map<string, Waiter>();
  let opened = untilOpen();

  function untilOpen(): PromiseWithResolvers<void> {
    const until = Promise.withResolvers<void>();
    keepRefusalQuiet(until.promise);
    return until;
  }

  return {
    async ask(command, { onSent, onPart } = {}) {
      await opened.promise;
      const id = idOf(command);
      const result = new Promise((resolve, reject) => waiting.set(id, { onPart, resolve, reject }));
      keepRefusalQuiet(result);
      await client.command(id, command);
      onSent?.(id);
      return result;
    },
    open() {
      opened.resolve();
      opened = untilOpen();
      opened.resolve();
    },
    abandon(message) {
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
