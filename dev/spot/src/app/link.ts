// How the page follows the server, and links again.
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
  /**
   * Follows the server until what it gives is called, telling `lost` why, once as the link ends,
   * and not again at each try that fails after.
   */
  start(lost: (why: string) => void): () => void;
};

export function followServer(client: Client, holders: Holders, t: Words): Link {
  const [state, setState] = createSignal<ReturnType<Link["state"]>>("connecting");
  // The state as it is, which the signal gives only once Solid flushes it.
  let now: ReturnType<Link["state"]> = "connecting";

  function become(next: ReturnType<Link["state"]>): void {
    now = next;
    setState(next);
  }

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
    if (event === "ready") become("open");
  }

  async function followOnce(signal: AbortSignal, lose: (why: string) => void): Promise<boolean> {
    try {
      for await (const { event, data } of client.events(signal)) hear(event, data);
    } catch (error) {
      if (signal.aborted) return false;
      /* istanbul ignore if -- events() and hear() throw Error alone */
      if (!(error instanceof Error)) throw error;
      // fetch throws a TypeError where it can't reach the server, or once the server has ended,
      // which may run again. Any other error, such as a missing or refused token, or an event that
      // the page can't read, comes again at each try.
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

  // The server that ran the session may come back with the same token, as when the session resumes.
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
        if (now === "lost") return;
        become("lost");
        lost(why);
      });
      return () => stop.abort();
    },
  };
}
