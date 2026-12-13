import type { Thread } from "../../../../../src/state/feedback";

export function askedOn(line: number, id: string, comment: string): Thread {
  return {
    id,
    path: "README.md",
    lines: { start: line, end: line },
    exchanges: [{ id, comment, state: "doing" }],
  };
}

/** Each exchange of `thread` with the worker's message `id` after those it held. */
export function toldMore(thread: Thread, id: string, text: string): Thread {
  return {
    ...thread,
    exchanges: thread.exchanges.map((exchange) => ({
      ...exchange,
      messages: [...(exchange.messages ?? []), { id, text }],
    })),
  };
}

export function answered(thread: Thread, text: string, message = `${thread.id}-m1`): Thread {
  return {
    ...thread,
    exchanges: thread.exchanges.map((exchange) => ({
      ...exchange,
      state: "done",
      messages: [{ id: message, text }],
    })),
  };
}
