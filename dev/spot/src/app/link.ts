import { type Accessor, createSignal } from "solid-js";
import {
  type EventName,
  eventDataOf,
  isEventName,
  type ServerEvents,
} from "../../../../plugins/spot/contract/events";
import { readByServer } from "../../../../plugins/spot/contract/message";
import type { Client } from "../api/client";
import type { Words } from "../i18n/words";

const RETRY_MS = 2000;

export type Holders = { [E in EventName]: (data: ServerEvents[E]) => void };

export type Link = {
  state: Accessor<"connecting" | "open" | "lost">;
  start(lost: (why: string) => void): () => void;
};

export function followServer(client: Client, holders: Holders, t: Words): Link {
  const [state, setState] = createSignal<ReturnType<Link["state"]>>("connecting");
  function hand<E extends EventName>(event: E, data: unknown): void {
    const take: Holders[E] = holders[event];
    take(
      readByServer(
        (value) => eventDataOf(event, value),
        data,
        (why) => t("notice.badEvent", event, why),
      ),
    );
  }

  function hear(event: string, data: unknown): void {
    if (!isEventName(event)) throw new Error(t("notice.unknownEvent", event));
    hand(event, data);
    if (event === "ready") setState("open");
  }

  async function followOnce(signal: AbortSignal, lose: (why: string) => void): Promise<boolean> {
    try {
      for await (const { event, data } of client.events(signal)) hear(event, data);
    } catch (error) {
      if (signal.aborted) return false;
      /* istanbul ignore if -- events() and hear() throw Error alone */
      if (!(error instanceof Error)) throw error;
      if (!(error instanceof TypeError)) {
        lose(error.message);
        return false;
      }
    }
    lose(t("notice.lost", t("notice.reopen")));
    return true;
  }

  function pause(ms: number, signal: AbortSignal): Promise<void> {
    return new Promise((resolve) => {
      const timer = setTimeout(resolve, ms);
      signal.addEventListener("abort", () => (clearTimeout(timer), resolve()), { once: true });
    });
  }

  async function follow(signal: AbortSignal, lose: (why: string) => void): Promise<void> {
    while (await followOnce(signal, lose)) {
      await pause(RETRY_MS, signal);
      if (signal.aborted) return;
    }
  }

  return {
    state,
    start(lost) {
      const stop = new AbortController();
      void follow(stop.signal, (why) => {
        const wasLost = setState((now) => now) === "lost";
        if (wasLost) return;
        setState("lost");
        lost(why);
      });
      return () => stop.abort();
    },
  };
}
