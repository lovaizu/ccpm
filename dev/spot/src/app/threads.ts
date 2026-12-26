// The threads as the server last gave them, and what the user does to them.
import { createStore, reconcile } from "solid-js";
import {
  type Decision,
  type Place,
  placeParamsOf,
  type Thread,
} from "../../../../plugins/spot/contract/thread";
import type { Client } from "../api/client";
import type { Ask } from "./commands";

export type Threads = {
  all(): readonly Thread[];
  /** Each thread that leaves the page, as once it's resolved. */
  hearGone(take: (thread: Thread) => void): () => void;
  setAll(threads: Thread[]): void;
  put(thread: Thread): void;
  drop(id: string): void;
  comment(place: Place, text: string): Promise<{ id: string; taken: Promise<void> }>;
  reply(thread: string, text: string): Promise<{ id: string; taken: Promise<void> }>;
  sendAgain(exchange: string): Promise<{ id: string; taken: Promise<void> }>;
  permit(id: string, request: string, decision: Decision): Promise<void>;
  stop(thread: string): Promise<void>;
  resolve(thread: string): Promise<void>;
};

// Matched by id, so that a message the server tells again keeps the element that shows it, as the
// user's selection and a drawn image or diagram in it stay. A permission card's id is its request.
function keyOf(item: { id?: string; request?: string }): string | undefined {
  return item.id ?? item.request;
}

export function makeThreads(client: Client, ask: Ask): Threads {
  const [threads, setThreads] = createStore<Thread[]>([]);
  // As the server last told them, which the store gives only once Solid flushes it.
  const held = new Map<string, Thread>();
  const hearing = new Set<(thread: Thread) => void>();

  function gone(thread: Thread): void {
    held.delete(thread.id);
    for (const take of hearing) take(thread);
  }

  async function sent(command: Parameters<Ask>[0]): Promise<{ id: string; taken: Promise<void> }> {
    const id = Promise.withResolvers<string>();
    const taken = ask(command, { onSent: id.resolve }).then(() => undefined);
    // A command that the server never held rejects before it gets an id.
    taken.catch(id.reject);
    return { id: await id.promise, taken };
  }

  return {
    all: () => threads,
    hearGone(take) {
      hearing.add(take);
      return () => hearing.delete(take);
    },
    // Each a copy of the store's own, as Solid's reconcile takes an object that it took before as
    // one that didn't change, though the store has changed since.
    setAll(all) {
      const ids = new Set(all.map(({ id }) => id));
      for (const thread of [...held.values()]) if (!ids.has(thread.id)) gone(thread);
      for (const thread of all) held.set(thread.id, thread);
      setThreads(reconcile(structuredClone(all), keyOf));
    },
    put(told) {
      held.set(told.id, told);
      const thread = structuredClone(told);
      setThreads((draft) => {
        const there = draft.find((each) => each.id === thread.id);
        if (there === undefined) draft.push(thread);
        else reconcile(thread, keyOf)(there);
      });
    },
    drop(id) {
      const thread = held.get(id);
      if (thread !== undefined) gone(thread);
      setThreads((draft) => {
        const at = draft.findIndex((each) => each.id === id);
        if (at !== -1) draft.splice(at, 1);
      });
    },
    comment: (place, text) =>
      sent({ command: "comment", params: { ...placeParamsOf(place), comment: text } }),
    reply: (thread, text) => sent({ command: "reply", params: { thread, comment: text } }),
    sendAgain: (exchange) => sent({ command: "again", params: { exchange } }),
    permit: (id, request, decision) => client.permit(id, request, decision),
    stop: (thread) => client.stop(thread),
    resolve: (thread) => client.resolve(thread),
  };
}
